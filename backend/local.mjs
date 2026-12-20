import {createServer} from "node:http";
import {Readable} from "node:stream";
import {mkdirSync} from "node:fs";
import worker from "../dist/server/index.js";
import {openDatabase} from "./db/sqlite.mjs";

const port = Number(process.env.PORT || 53791);
const host = "127.0.0.1:"+port;
const ownerPreview = process.argv.includes("--owner");
mkdirSync(".local",{recursive:true});
const DB = openDatabase(".local/portfolio.sqlite");
const server = createServer(async (incoming,outgoing)=>{
  try {
    if (incoming.headers.host !== host || !/^\/(?![\/\\])/.test(incoming.url)) {
      outgoing.writeHead(400).end();return;
    }
    const headers = new Headers();
    for(const key of ["content-type","content-length","origin","sec-fetch-site"]) {
      if(incoming.headers[key]) headers.set(key,incoming.headers[key]);
    }
    if (ownerPreview) {
      headers.set("oai-authenticated-user-id","local-owner");
      headers.set("oai-authenticated-user-email","avirajbhawrha@gmail.com");
    }
    const method = incoming.method;
    const body = ["GET","HEAD"].includes(method) ? undefined : Readable.toWeb(incoming);
    const request = new Request("http://"+host+incoming.url,{method,headers,body,duplex:"half"});
    const response = await worker.fetch(request,{DB});
    outgoing.writeHead(response.status,Object.fromEntries(response.headers));
    outgoing.end(Buffer.from(await response.arrayBuffer()));
  } catch {outgoing.writeHead(500).end("Server error");}
});
server.listen(port,"127.0.0.1",()=>console.log("Local: http://"+host+"/" + (ownerPreview?" (local owner preview)":"")));
process.on("SIGINT",()=>server.close(()=>DB.close()));

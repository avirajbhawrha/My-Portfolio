import {mkdirSync, readFileSync, writeFileSync, copyFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import assert from "node:assert/strict";

process.chdir(fileURLToPath(new URL("../",import.meta.url)));
const files = ["index.html","Aviraj-Bhawrha-Resume.pdf","app.js","projects.js","styles.css","landscape.js",
  "assets/dm-sans.woff2","assets/dm-sans-license.txt","assets/mark.svg"];
const types = {html:"text/html",js:"text/javascript",css:"text/css",svg:"image/svg+xml",
  pdf:"application/pdf",woff2:"font/woff2",txt:"text/plain"};
const assets={};
function add(route,path) {
  const ext=path.split(".").pop();
  const binary = ext === "woff2" || ext === "pdf";
  const data=readFileSync(path,binary?"base64":"utf8");
  assets[route]={binary,data,mime:types[ext]+(binary?"":"; charset=utf-8")};
}
for(const file of files) add("/"+file,"frontend/"+file);
add("/inbox","frontend/inbox/index.html");
add("/inbox.js","frontend/inbox/inbox.js");
const source = [
  "const assets = "+JSON.stringify(assets)+";",
  assets["/projects.js"].data, readFileSync("backend/worker.js","utf8")
].join("\n");
mkdirSync("dist/server",{recursive:true});
mkdirSync("dist/.openai",{recursive:true});
writeFileSync("dist/server/index.js",source);
copyFileSync(".openai/hosting.json","dist/.openai/hosting.json");
const worker = await import("../dist/server/index.js");
assert.equal(typeof worker.default.fetch,"function");
console.log("Built portfolio Worker with "+Object.keys(assets).length+" routes.");
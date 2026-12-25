import {mkdirSync, readFileSync, writeFileSync, copyFileSync, cpSync} from "node:fs";
import {fileURLToPath} from "node:url";
import assert from "node:assert/strict";

process.chdir(fileURLToPath(new URL("../",import.meta.url)));
// Keep the existing public URLs independent of the source folder layout.
const routes = {
  "/index.html": "index.html",
  "/Aviraj-Bhawrha-Resume.pdf": "assets/Aviraj-Bhawrha-Resume.pdf",
  "/app.js": "js/app.js",
  "/projects.js": "js/projects.js",
  "/styles.css": "css/styles.css",
  "/landscape.js": "js/landscape.js",
  "/assets/dm-sans.woff2": "assets/dm-sans.woff2",
  "/assets/dm-sans-license.txt": "assets/dm-sans-license.txt",
  "/assets/mark.svg": "assets/mark.svg",
  "/assets/portfolio-preview.jpg": "assets/portfolio-preview.jpg",
  "/inbox": "inbox/index.html",
  "/inbox.js": "inbox/inbox.js"
};
const types = {html:"text/html",js:"text/javascript",css:"text/css",svg:"image/svg+xml",
  pdf:"application/pdf",woff2:"font/woff2",jpg:"image/jpeg",txt:"text/plain"};
const assets={};
function add(route,path) {
  const ext=path.split(".").pop();
  const binary = ext === "woff2" || ext === "pdf" || ext === "jpg";
  const data=readFileSync(path,binary?"base64":"utf8");
  assets[route]={binary,data,mime:types[ext]+(binary?"":"; charset=utf-8")};
}
for (const [route,file] of Object.entries(routes)) add(route,"frontend/"+file);

// The source homepage also works directly from disk, using relative filesystem paths.
const home = assets["/index.html"];
for (const [route,file] of Object.entries(routes)) {
  if (file !== route.slice(1)) {
    home.data = home.data.replaceAll('href="'+file, 'href="'+route.slice(1))
                         .replaceAll('src="'+file, 'src="'+route.slice(1));
  }
}
assets["/styles.css"].data = assets["/styles.css"].data.replaceAll('url("../assets/', 'url("assets/');
const source = [
  "const assets = "+JSON.stringify(assets)+";",
  assets["/projects.js"].data, readFileSync("backend/worker.js","utf8")
].join("\n");
mkdirSync("dist/server",{recursive:true});
mkdirSync("dist/.openai",{recursive:true});
writeFileSync("dist/server/index.js",source);
copyFileSync(".openai/hosting.json","dist/.openai/hosting.json");
cpSync("backend/db/migrations","dist/.openai/drizzle",{recursive:true});
const worker = await import("../dist/server/index.js");
assert.equal(typeof worker.default.fetch,"function");
console.log("Built portfolio Worker with "+Object.keys(assets).length+" routes.");

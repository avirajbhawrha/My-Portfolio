import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync, existsSync} from "node:fs";
import worker from "../../dist/server/index.js";
import cloudflare from "../cloudflare.mjs";
import {openDatabase} from "../db/sqlite.mjs";
const base = "https://portfolio.example";
const owner = {"oai-authenticated-user-id":"owner","oai-authenticated-user-email":"avirajbhawrha@gmail.com"};
const form = {name:" Test visitor ",email:"Person@Example.org",message:"Test message"};
function setup(t) {
  const DB = openDatabase();
  t.after(()=>DB.close());
  const request = (path,options) => worker.fetch(new Request(base+path,options),{DB});
  const submit = (fields,headers={})=>request("/api/contact",{
    method:"POST",body:JSON.stringify({...form,...fields}),
    headers:{"Content-Type":"application/json","Origin":base,...headers}
  });
  return {request,submit,DB};
}

test("serves portfolio assets and only shows the owner link to the owner",async t=>{
  const {request}=setup(t);
  const home=await request("/");
  assert.match(await home.text(),/data-server="true">/);
  assert.match(await (await request("/",{headers:owner})).text(),/data-owner="true"/);
  assert.equal((await request("/assets/projects.png")).status,404);
  for(const p of ["/server/index.js","/.openai/hosting.json","/drizzle/0000_portfolio.sql","/inbox.html",
    "/frontend/inbox/index.html","/backend/worker.js","/backend/db/migrations/0000_portfolio.sql",
    "/.openai/drizzle/0000_portfolio.sql","/backend/db/sqlite.mjs"])
    assert.equal((await request(p)).status,404);
});
test("homepage assets resolve on disk and through the deployed Worker",async t=>{
  const {request}=setup(t);
  const file=new URL("../../frontend/index.html",import.meta.url);
  const links=html=>Array.from(html.matchAll(/(?:src|href)="([^"]+)"/g),m=>m[1])
    .filter(link=>!link.startsWith("#") && !link.startsWith("/") && !link.includes(":"));
  const source=links(readFileSync(file,"utf8"));
  const served=links(await (await request("/")).text());
  assert.equal(served.length,source.length);
  for (const link of source) assert.ok(existsSync(new URL(link,file)),link);
  for (const link of new Set(served)) {
    const response=await request("/"+link);
    assert.equal(response.status,200,link);
  }
});
test("LinkedIn can read the initial HTML and fetch the public preview without signing in",async ()=>{
  const url="https://aviraj-portfolio.avirajj-portfolio.workers.dev/";
  const title="Aviraj Bhawrha — Data Analyst Portfolio";
  const crawl=(url,method="GET")=>cloudflare.fetch(new Request(url,{
    method,headers:{"User-Agent":"LinkedInBot/1.0"}
  }),{},{});
  const home=await crawl(url);
  assert.equal(home.status,200);
  const head=(await home.text()).split("<script",1)[0];
  assert.ok(head.includes(`<title>${title}</title>`));
  assert.ok(head.includes(`<link rel="canonical" href="${url}">`));
  const meta=Object.fromEntries(Array.from(head.matchAll(/<meta (?:property|name)="([^"]+)" content="([^"]+)"/g),
    ([,key,value])=>[key,value]));
  assert.equal(meta["og:title"],title);
  assert.equal(meta["og:url"],url);
  assert.equal(meta["og:type"],"website");
  assert.ok(meta.description);
  assert.equal(meta["og:description"],meta.description);
  assert.equal(meta["og:image"],url+"assets/portfolio-preview.jpg");
  assert.equal(meta["og:image:type"],"image/jpeg");
  assert.equal(meta["og:image:width"],"1200");
  assert.equal(meta["og:image:height"],"627");
  assert.ok(meta["og:image:alt"]);
  const original=readFileSync(new URL("../../frontend/assets/portfolio-preview.jpg",import.meta.url));
  for(const method of ["HEAD","GET"]) {
    const image=await crawl(meta["og:image"],method);
    assert.equal(image.status,200);
    assert.equal(image.headers.get("content-type"),"image/jpeg");
    assert.match(image.headers.get("cache-control"),/public/);
    if(method==="HEAD") assert.equal(image.body,null);
    else assert.deepEqual(Buffer.from(await image.arrayBuffer()),original);
  }
});
test("only the signed-in owner can read messages",async t=>{
  const {request,submit}=setup(t);
  const delivery = await submit({});
  assert.equal(delivery.status,201);
  assert.deepEqual(await delivery.json(),{saved:true});
  for(const path of ["/inbox","/api/inbox"]) {
    assert.equal((await request(path)).status,403);
    assert.equal((await request(path,{headers:{"oai-authenticated-user-email":owner["oai-authenticated-user-email"]}})).status,403);
    assert.equal((await request(path,{headers:{...owner,"oai-authenticated-user-email":"guest@example.org"}})).status,403);
  }
  const inbox=await request("/api/inbox",{headers:owner});
  assert.match(inbox.headers.get("cache-control"),/no-store/);
  const {messages,next}=await inbox.json();
  assert.equal(next,null);
  assert.equal(messages.length,1);
  assert.equal(messages[0].name,"Test visitor");
  assert.equal(messages[0].email,"person@example.org");
  assert.equal(messages[0].message,form.message);
});
test("direct Cloudflare hosting uses only verified Access identity for the inbox",async t=>{
  const {DB}=setup(t);
  const request=(path,ctx,options={})=>cloudflare.fetch(new Request(base+path,options),{DB},ctx);
  const verified=email=>({access:{getIdentity:async()=>({email})}});
  const unavailable={access:{getIdentity:async()=>{throw new Error("offline")}}};
  const home=await request("/",{}, {headers:owner});
  assert.doesNotMatch(await home.text(),/data-owner="true"/);
  const posted=await request("/api/contact",{},{
    method:"POST",headers:{"Content-Type":"application/json",Origin:base},body:JSON.stringify(form)
  });
  assert.equal(posted.status,201);
  for (const ctx of [{},unavailable,verified("guest@example.org")]) {
    for (const path of ["/inbox","/api/inbox"]) {
      assert.equal((await request(path,ctx,{headers:owner})).status,403);
    }
  }
  const admin=verified(owner["oai-authenticated-user-email"]);
  assert.equal((await request("/inbox",admin)).status,200);
  const result=await (await request("/api/inbox",admin)).json();
  assert.equal(result.messages[0].message,form.message);
});
test("rejects invalid bodies, cross-site posts, spam and oversized content",async t=>{
  const {request,submit,DB}=setup(t);
  assert.equal((await request("/api/contact")).status,405);
  assert.equal((await submit({},{Origin:"https://other.example"})).status,403);
  assert.equal((await submit({},{"Content-Type":"text/plain"})).status,415);
  assert.equal((await submit({message:"a".repeat(17000)})).status,413);
  for(const data of [{name:" "},{email:"invalid"},{email:"person@example.org\ncc:test@example.org"},
    {message:"   "},{message:"b".repeat(3001)},{website:"filled"},{name:{}}])
    assert.equal((await submit(data)).status,422);
  assert.equal((await DB.prepare("SELECT COUNT(*) AS n FROM messages").first()).n,0);
});
test("limits duplicate submissions, applies a global limit, and paginates the inbox",async t=>{
  const {submit,request,DB}=setup(t);
  const results=await Promise.all([submit({}),submit({})]);
  assert.deepEqual(results.map(r=>r.status).sort(),[201,429]);
  for(let n=1;n<20;n++) assert.equal((await submit({email:n+"@example.org"})).status,201);
  assert.equal((await submit({email:"other@example.org"})).status,429);
  await DB.prepare("UPDATE messages SET created_at=0").run();
  assert.equal((await submit({})).status,201);
  const page = await (await request("/api/inbox",{headers:owner})).json();
  assert.equal(page.messages.length,20);
  const next = await (await request("/api/inbox?before="+page.next,{headers:owner})).json();
  assert.equal(next.messages.length,1);
  assert.equal(next.messages[0].id,1);
});
test("keeps all curated entries and adds only new public repositories, caching between visits",async t=>{
  const {request,DB}=setup(t);
  const repo={owner:{login:"avirajbhawrha"},name:"New-repo",private:false,description:"<demo>",language:"Python"};
  const github=t.mock.method(globalThis,"fetch",async()=>Response.json([repo,repo,
    {...repo,name:"Terminus-Project"},{...repo,name:"Cricketlytics"},{...repo,name:"Private-repo",private:true}]));
  const read = async()=>await (await request("/api/projects")).json();
  const data=await read();
  assert.equal(data.projects.length,12);
  assert.equal(data.projects.at(-1).repo,"New-repo");
  const cached = await read();
  assert.equal(cached.source,"cache");
  for (const result of [data,cached]) {
    assert.ok(!result.projects.some(p=>p.repo.toLowerCase()==="terminus-project"));
  }
  assert.equal(github.mock.callCount(),1);
  await DB.prepare("UPDATE project_cache SET retry_after=0").run();
  github.mock.mockImplementation(async()=>new Response(null,{status:503}));
  assert.equal((await read()).projects.length,12);
  assert.equal((await read()).source,"cache");
  assert.equal(github.mock.callCount(),2);
});
test("fallback project list works without upstream data and failed writes never report success",async t=>{
  const {request,DB}=setup(t);
  t.mock.method(globalThis,"fetch",async()=>{throw new Error("offline");});
  const data=await (await request("/api/projects")).json();
  assert.equal(data.source,"curated");
  assert.equal(data.projects.length,11);
  assert.ok(data.projects.every(p=>p.repo && p.summary && !("cover" in p)));
  assert.deepEqual(data.projects.filter(p=>p.featuredTool).map(p=>p.repo), [
    "Customer-Lifetime-Value-Churn-Risk-Analysis","Retail-Customer-Insight","heart-disease-analysis"
  ]);
  const failed=await worker.fetch(new Request(base+"/api/contact",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(form)}),{});
  assert.equal(failed.status,503);
});
test("original resume is served as a PDF with separate preview and download responses",async t=>{
  const {request} = setup(t);
  const path = "/Aviraj-Bhawrha-Resume.pdf";
  const original = readFileSync(new URL("../../frontend/assets"+path,import.meta.url));
  assert.equal(original.subarray(0,5).toString(),"%PDF-");
  const page = await (await request("/")).text();
  assert.ok(page.includes('href="'+path.slice(1)+'"'));
  assert.ok(page.includes('href="'+path.slice(1)+'?download=1"'));
  for(const [suffix,kind] of [["","inline"],["?download=1","attachment"]]) {
    const response = await request(path+suffix);
    assert.equal(response.status,200);
    assert.equal(response.headers.get("content-type"),"application/pdf");
    assert.equal(response.headers.get("content-disposition"),kind+'; filename="'+path.slice(1)+'"');
    assert.deepEqual(Buffer.from(await response.arrayBuffer()),original);
  }
});
test("the homepage contains the interactive terminal and skills and expandable projects",async t=>{
  const {request}=setup(t);
  const html=await (await request("/")).text();
  assert.match(html, /<footer[^>]*><span>\u00a9 2026 Aviraj Bhawrha<\/span>/);
  assert.doesNotMatch(html, /design-credit|Git Lingo/i);
  for(const marker of ['id="view-path"', 'id="repo-count"', 'id="command"', 'data-command="projects"', 'data-command="skills"', 'id="show-projects"', 'id="project-rows"', 'Show more', 'Advanced Excel', 'Scikit-learn', 'Exploratory data analysis (EDA)', 'data modelling', 'id="about"', 'id="contact"']) {
    assert.ok(html.includes(marker),marker);
  }
});

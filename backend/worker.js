// The build appends this handler to the curated project data and the asset map.
const OWNER = "avirajbhawrha@gmail.com";
const GITHUB = "avirajbhawrha";
const HOUR = 3600000;
const MAX_BODY = 16384;
const privateHeaders = {
  "cache-control": "private, no-store",
  "x-content-type-options": "nosniff",
  "referrer-policy": "same-origin"
};

function json(data, status = 200, headers = {}) {
  return Response.json(data, {status, headers: {...privateHeaders, ...headers}});
}
const failure = (status, error) => json({error}, status);
const wrongMethod = allow => json({error: "Method not allowed."}, 405, {Allow:allow});

function isOwner(req) {
  // Sites supplies authenticated identity. The local adapter discards any inbound identity headers.
  return Boolean(req.headers.get("oai-authenticated-user-id")) &&
    req.headers.get("oai-authenticated-user-email")?.trim().toLowerCase() === OWNER;
}

async function readForm(request) {
  if (Number(request.headers.get("content-length")) > MAX_BODY) return null;
  if (!request.body) return {};
  const reader = request.body.getReader();
  const bytes = new Uint8Array(MAX_BODY);
  let size = 0;
  for (;;) {
    const {value,done} = await reader.read();
    if (done) break;
    if (size + value.length > MAX_BODY) {
      await reader.cancel();
      return null;
    }
    bytes.set(value, size);
    size += value.length;
  }
  try {
    const parsed = JSON.parse(new TextDecoder("utf-8", {fatal:true}).decode(bytes.subarray(0,size)));
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch { return {}; }
}

async function submit(request, db) {
  const origin = request.headers.get("origin");
  if ((origin && origin !== new URL(request.url).origin) ||
      request.headers.get("sec-fetch-site") === "cross-site") return failure(403, "Use the portfolio contact form.");
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json")
    return failure(415, "Send JSON.");
  const data = await readForm(request);
  if (!data) return failure(413, "Please shorten your message.");
  const field = key => typeof data[key] === "string" ? data[key].trim() : "";
  const name = field("name"), email = field("email").toLowerCase(), message = field("message");
  if (field("website") || !name || name.length > 80 || /[\x00-\x1f\x7f]/.test(name))
    return failure(422, "Enter your name, up to 80 characters.");
  if (email.length > 254 || !/^[a-z0-9._%+~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(email))
    return failure(422, "Enter a valid email address.");
  if (!message || message.length > 3000 || /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(message))
    return failure(422, "Enter a message of up to 3,000 characters.");
  const now = Date.now();
  // A single conditional write handles simultaneous submissions and repeated clicks.
  const result = await db.prepare(
    "INSERT INTO messages (name, email, message, created_at) SELECT ?, ?, ?, ? " +
    "WHERE NOT EXISTS (SELECT 1 FROM messages WHERE created_at > ? AND email = ?) " +
    "AND (SELECT COUNT(*) FROM messages WHERE created_at > ?) < 20"
  ).bind(name,email,message,now,now-60000,email,now-60000).run();
  if (!result.meta.changes)
    return json({error:"Please wait a minute before sending another message."},429,{"Retry-After":"60"});
  return json({saved:true},201);
}

async function inbox(url, db) {
  const before = Number(url.searchParams.get("before") ?? Number.MAX_SAFE_INTEGER);
  if (!Number.isSafeInteger(before) || before < 1) return failure(400,"Invalid page.");
  const {results} = await db.prepare(
    "SELECT id, name, email, message, created_at FROM messages WHERE id < ? ORDER BY id DESC LIMIT 21"
  ).bind(before).all();
  return json({messages:results.slice(0,20),next:results.length>20?results[19].id:null});
}

async function fetchRepos() {
  const repos = [];
  const signal = AbortSignal.timeout(5500);
  for (let page=1;page<=10;page++) {
    const url = "https://api.github.com/users/"+GITHUB+"/repos?type=owner&sort=created&per_page=100&page="+page;
    const response = await fetch(url, {signal,headers:{"User-Agent":"Aviraj-Portfolio","Accept":"application/vnd.github+json"}});
    if (!response.ok) throw new Error("Repository list unavailable");
    const rows = await response.json();
    if (!Array.isArray(rows)) throw new Error("Unexpected response");
    for (const r of rows) {
      if (r.private !== false || r.owner?.login?.toLowerCase() !== GITHUB || !/^[a-z0-9_.-]{1,100}$/i.test(r.name)) continue;
      repos.push({name:r.name,description:String(r.description||"").slice(0,280),language:String(r.language||"").slice(0,48)});
    }
    if (rows.length < 100) break;
  }
  return repos;
}

function catalog(repos) {
  const known = new Set(projects.filter(p=>p.repo).map(p=>p.repo.toLowerCase()));
  // Keep unlisted repositories out of both cached and fresh GitHub results.
  known.add("terminus-project");
  const additions = [];
  for (const repo of repos) {
    if (known.has(repo.name.toLowerCase())) continue;
    known.add(repo.name.toLowerCase());
    const title = repo.name.replace(/[_-]+/g," ").trim() || repo.name;
    const description = repo.description || "Explore the files and documentation for " + title + " on GitHub.";
    additions.push({
      title, repo:repo.name, category:"GitHub", tags:[repo.language || "GitHub"],
      summary:description, detail:description
    });
  }
  return [...projects, ...additions];
}

async function listProjects(db) {
  let repos = [], refreshedAt = 0, source = "curated";
  try {
    const now = Date.now();
    const cached = await db.prepare("SELECT * FROM project_cache WHERE id = 1").first();
    if (cached) {
      repos = JSON.parse(cached.payload);
      refreshedAt = cached.refreshed_at;
      if (refreshedAt) source = "cache";
    }
    // Only one request refreshes GitHub. Keep the last successful result if it times out.
    if (!cached || cached.retry_after <= now) {
      const lease = await db.prepare(
        "INSERT INTO project_cache (id, payload, refreshed_at, retry_after) VALUES (1,'[]',0,?) " +
        "ON CONFLICT(id) DO UPDATE SET retry_after=excluded.retry_after WHERE project_cache.retry_after <= ?"
      ).bind(now+300000,now).run();
      if (lease.meta.changes) {
        repos = await fetchRepos();
        refreshedAt = now;
        source = "github";
        await db.prepare("UPDATE project_cache SET payload=?,refreshed_at=?,retry_after=? WHERE id=1")
          .bind(JSON.stringify(repos),now,now+HOUR).run();
      }
    }
  } catch { /* The curated collection remains available even on the first visit. */ }
  return json({projects:catalog(repos),source,refreshedAt:refreshedAt || null});
}

function asset(path, method, owner, download = false) {
  if (path === "/") path="/index.html";
  const file = Object.hasOwn(assets,path) && assets[path];
  if (!file) return failure(404,"Not found.");
  let content = file.data;
  const page = file.mime.startsWith("text/html");
  if (path === "/index.html") {
    content = content.replace('<body id="home">','<body id="home" data-server="true"'+(owner?' data-owner="true"':'')+'>');
  }
  if (file.binary && method !== "HEAD") {
    content = Uint8Array.fromBase64 ? Uint8Array.fromBase64(content) : Uint8Array.from(atob(content),c=>c.charCodeAt(0));
  }
  return new Response(method==="HEAD"?null:content,{headers:{
    ...privateHeaders,"content-type":file.mime,
    ...(file.mime === "application/pdf" ? {
      "content-disposition": (download ? "attachment" : "inline") + '; filename="Aviraj-Bhawrha-Resume.pdf"'
    } : {}),
    "cache-control":path === "/assets/portfolio-preview.jpg" ? "public, max-age=86400" :
      page ? "private, no-store" : "private, max-age=0, must-revalidate"
  }});
}

export default {
  async fetch(request, env) {
    try {
      const url = new URL(request.url);
      const path = url.pathname;
      const method = request.method;
      if (path === "/api/projects") return method==="GET" ? await listProjects(env.DB) : wrongMethod("GET");
      if (path === "/api/contact") return method==="POST" ? await submit(request,env.DB) : wrongMethod("POST");
      if (path === "/api/inbox" || path === "/inbox") {
        if (!isOwner(request)) return failure(403,"Sign in as the portfolio owner to view messages.");
        if (method !== "GET") return wrongMethod("GET");
        return path === "/api/inbox" ? await inbox(url,env.DB) : asset(path,method,true);
      }
      if (method !== "GET" && method !== "HEAD") return wrongMethod("GET, HEAD");
      return asset(path,method,isOwner(request),url.searchParams.get("download")==="1");
    } catch {
      return failure(503,"Could not complete the request. Please try again later.");
    }
  }
};
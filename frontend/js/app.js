const $ = (selector) => document.querySelector(selector);
const root = document.documentElement;
const icon = (name) => '<svg aria-hidden="true"><use href="#' + name + '"/></svg>';
const theme = $("#theme");
function syncTheme() {
  const dark = root.dataset.theme === "dark";
  theme.innerHTML = icon(dark ? "sun" : "moon");
  theme.setAttribute("aria-label", "Switch to " + (dark ? "light" : "dark") + " mode");
  window.dispatchEvent(new Event("colorchange"));
}
syncTheme();
theme.onclick = () => {
  root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
  try { localStorage.setItem("aviraj-theme", root.dataset.theme); } catch {}
  syncTheme();
};

const toggle = $("#toggle");
function menu(open) {
  $("#nav").classList.toggle("menu-visible", open);
  toggle.setAttribute("aria-expanded", open);
  toggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
  toggle.innerHTML = icon(open ? "close" : "menu-icon");
}
toggle.onclick = () => menu(toggle.getAttribute("aria-expanded") !== "true");
document.addEventListener("click", e => {
  if (!e.composedPath().includes(toggle) && $("#nav").classList.contains("menu-visible")) menu(false);
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && $("#nav").classList.contains("menu-visible")) {
    menu(false);
    toggle.focus();
  }
});
const navigation = [...document.querySelectorAll('#nav a[href^="#"]')];
function updateNav() {
  const y = window.scrollY;
  $("header").classList.toggle("solid", y > 12);
  let active = navigation[0];
  for (const link of navigation.slice(1)) {
    if ($(link.hash).getBoundingClientRect().top <= innerHeight * .34) active = link;
  }
  if (y + innerHeight >= root.scrollHeight - 3) active = navigation.at(-1);
  navigation.forEach(a => a === active ? a.setAttribute("aria-current","location") : a.removeAttribute("aria-current"));
}
window.addEventListener("scroll", updateNav, { passive: true });
window.addEventListener("resize", updateNav);

const dialog = $("dialog");
const motionOff = matchMedia("(prefers-reduced-motion: reduce)");
const reveal = "IntersectionObserver" in window ? new IntersectionObserver(entries=>{
  let delay = 0;
  for (const {target, isIntersecting} of entries) {
    if (!isIntersecting) continue;
    reveal.unobserve(target);
    if (motionOff.matches || !target.animate || !target.isConnected || target.matches(":focus-within")) continue;
    target.animate([{opacity:.25,translate:"0 20px"},{opacity:1,translate:"0 0"}],
      {duration:430,delay,easing:"cubic-bezier(.2,.75,.25,1)",fill:"backwards"});
    delay = Math.min(delay+55,110);
  }
}, {rootMargin:"0px 0px 25px"}) : null;
document.querySelectorAll(".about > div, #contact > div").forEach(el=>reveal?.observe(el));
motionOff.addEventListener("change",()=>{
  if (motionOff.matches) document.getAnimations?.().forEach(a=>a.cancel());
});
function escapeText(value) {
  const element = document.createElement("span");
  element.textContent = value;
  return element.innerHTML.replaceAll('"',"&quot;").replaceAll("'","&#39;");
}
const tags = project => '<div class="tags">' + project.tags.map(s => '<span>'+escapeText(s)+'</span>').join("") + '</div>';
const link = p => "https://github.com/avirajbhawrha/" + encodeURIComponent(p.repo);
const out = ' target="_blank" rel="noopener"';
function details(p) {
  const url = link(p);
  const label = "View on GitHub";
  const companion = p.extra ? '<a class="button secondary" href="'+url+'/blob/main/'+p.extra[1]+'"'+out+'>'+p.extra[0]+'</a>' : "";
  $("#detail").innerHTML = '<div class="text"><h2 id="detail-heading">'+escapeText(p.title)+'</h2>'+tags(p)+
    '<p>'+escapeText(p.detail)+'</p><div class="actions"><a class="button primary" href="'+url+'"'+out+'>'+icon("github")+label+'</a>'+companion+'</div></div>';
  dialog.showModal();
  dialog.scrollTop = 0;
}
$("#dismiss").onclick = () => dialog.close();
dialog.addEventListener("click", e => {
  if (e.target !== dialog) return;
  const box = dialog.getBoundingClientRect();
  if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) dialog.close();
});

const featured = projects.filter(p => p.featuredTool);
const rows = $("#project-rows");
const expand = $("#show-projects");
let expanded = false;

function renderProjects() {
  const visible = expanded ? projects : featured;
  const fragment = document.createDocumentFragment();
  for (const project of visible) {
    const row = document.createElement("tr");
    const name = document.createElement("th");
    name.scope = "row";
    name.textContent = project.title;
    row.append(name);
    row.insertCell().textContent = project.summary;
    if (expanded) {
      const source = document.createElement("a");
      source.href = link(project);
      source.target = "_blank";
      source.rel = "noopener";
      source.textContent = "GitHub ↗";
      source.setAttribute("aria-label", project.title + " on GitHub");
      row.insertCell().append(source);
    }
    fragment.append(row);
  }
  rows.replaceChildren(fragment);
  $("#repo-heading").hidden = !expanded;
  expand.hidden = projects.length <= featured.length;
  expand.setAttribute("aria-expanded", expanded);
  expand.querySelector("span").textContent = expanded ? "Show less" : "Show more";
  $("#project-total").textContent = projects.length;
  $("#repo-count").textContent = projects.length + " repos";
  $("#results").textContent = visible.length + " of " + projects.length + " projects shown";
  updateNav();
}
expand.onclick = () => {
  expanded = !expanded;
  renderProjects();
  if (expanded) {
    const firstNew = rows.children[featured.length];
    firstNew.querySelector("a").focus({preventScroll:true});
    firstNew.scrollIntoView({block:"nearest"});
  } else {
    $("#work-title").focus({preventScroll:true});
    $("#projects").scrollIntoView({block:"start"});
  }
};
renderProjects();

const copy = $("#copy-email");
let copiedTimer;
copy.onclick = async () => {
  clearTimeout(copiedTimer);
  const email = $("#email");
  try {
    await navigator.clipboard.writeText(email.textContent.trim());
    copy.innerHTML = icon("check") + '<span role="status">Copied!</span>';
  } catch {
    const selection = window.getSelection();
    selection.selectAllChildren(email);
    copy.innerHTML = '<span role="status">Email selected</span>';
  }
  copiedTimer = setTimeout(() => { copy.innerHTML = icon("copy") + '<span>Copy email</span>'; }, 2200);
};

// A small set of portfolio commands. Input selects a view and is never executed as code.
const commandBox = $("#command");
const outPanel = $("#output");
const shortcutButtons = [...document.querySelectorAll("[data-command]")];
const sections = new Set(["projects","skills","education","contact","resume","whoami","help","clear"]);
let activeSection = "projects";
function updatePath(name = activeSection) {
  const path = $("#view-path");
  const next = name === "clear" ? "~/" : "~/" + name;
  $("#view-label").textContent = name === activeSection ? "Viewing" : "Open";
  if (path.textContent === next) return;
  path.textContent = next;
  if (!motionOff.matches) path.animate?.([{opacity:.3,translate:"0 4px"},{opacity:1,translate:"0 0"}],{duration:180});
}
function showCommand(query) {
  const command = query.trim().toLowerCase().replace(/^\$\s*/, "") || "help";
  $("#command-name").textContent = command;
  activeSection = sections.has(command) ? command : "help";
  updatePath();
  outPanel.classList.toggle("skill-output", command === "skills");
  outPanel.replaceChildren();
  shortcutButtons.forEach(b=>b.setAttribute("aria-pressed",b.dataset.command===command));
  function line(text,side="",action=null) {
    const row=document.createElement(action?"button":"div");
    row.className="console-line";
    const title=document.createElement("span");
    title.textContent=text;
    row.append(title);
    if (side) {
      const suffix=document.createElement("span");
      suffix.textContent=side;
      row.append(suffix);
    }
    if (action) row.onclick=action;
    outPanel.append(row);
  }
  switch(command) {
    case "projects":
      for (const p of featured) line(p.title,p.featuredTool,()=>details(p));
      break;
    case "skills":
      for (const group of document.querySelectorAll(".skills > div")) {
        line(group.querySelector("dd").textContent, group.querySelector("dt").textContent);
      }
      break;
    case "education":
      line("B.E. in Computer Science");
      line("MVJ College of Engineering");
      line("Bengaluru","Class of 2027");
      break;
    case "contact":
      line($("#email").textContent.trim(),"",()=>$("#email").click());
      line("LinkedIn","Profile",()=>$(".networks a[aria-label='LinkedIn profile']").click());
      line("GitHub","Profile",()=>$(".networks a[aria-label='GitHub profile']").click());
      break;
    case "whoami":
      line("Computer science student");
      line("Bengaluru, India");
      line("Open to data analyst roles");
      break;
    case "resume":
      line("View résumé","PDF",()=>$(".view-resume").click());
      line("Download résumé","1 page",()=>$(".resume [download]").click());
      break;
    case "clear": break;
    default:
      line(command==="help"?"Available commands":"Unknown command. Try");
      line("projects, skills, education");
      line("contact, resume, whoami, clear");
  }
  if (!motionOff.matches) outPanel.animate?.([{opacity:.25,translate:"0 6px"},{opacity:1,translate:"0 0"}],{duration:230});
}
shortcutButtons.forEach(button=>{
  button.onclick=()=>showCommand(button.dataset.command);
  button.addEventListener("pointerenter",event=>{
    if(event.pointerType==="mouse") updatePath(button.dataset.command);
  });
  button.addEventListener("pointerleave",()=>updatePath());
  button.addEventListener("focus",()=>updatePath(button.dataset.command));
  button.addEventListener("blur",()=>updatePath());
});
$("#prompt").addEventListener("submit",event=>{
  event.preventDefault();
  showCommand(commandBox.value);
  commandBox.value="";
});
showCommand("projects");

// Measure the populated terminal once, then move the same window into its place.
function startIntro() {
  if (root.dataset.intro !== "pending") return;
  // Links opened in a background tab should play when the visitor switches to it.
  if (document.hidden) {
    document.addEventListener("visibilitychange", startIntro, {once:true});
    return;
  }
  if (motionOff.matches || scrollY || (location.hash && location.hash !== "#home")) {
    root.dataset.intro = "done";
    return;
  }
  const dock = $(".console");
  const screen = $(".screen");
  const log = $(".boot-log");
  const canvas = $("#terrain");
  const destination = screen.getBoundingClientRect();
  const width = log.offsetWidth + 2;
  const height = log.offsetHeight + $(".screen-head").offsetHeight + 2;
  const dx = (root.clientWidth - width) / 2 - destination.left;
  const dy = (root.clientHeight - height) / 2 - destination.top;
  const animations = [];
  const controller = new AbortController();
  const options = {signal:controller.signal};
  const timeout = setTimeout(finish, 3200);
  function finish() {
    controller.abort();
    clearTimeout(timeout);
    animations.forEach(animation => animation.cancel());
    dock.style.removeProperty("height");
    root.dataset.intro = "done";
  }
  function animate(element, frames, delay, duration, extra = {}) {
    const animation = element.animate(frames, {
      delay, duration, fill:"both", easing:"ease-in-out", ...extra
    });
    animations.push(animation);
    return animation;
  }
  function reveal(element, delay, duration, distance = 12) {
    return animate(element, [{opacity:0, translate:"0 "+distance+"px"}, {opacity:1, translate:"0 0"}],
      delay, duration, {easing:"cubic-bezier(.2,.75,.25,1)"});
  }

  for (const event of ["click","keydown","scroll","resize","pagehide","hashchange"]) {
    window.addEventListener(event, finish, options);
  }
  motionOff.addEventListener("change", finish, options);
  document.addEventListener("visibilitychange", finish, options);
  dock.style.height = destination.height+"px";
  root.dataset.intro = "playing";

  reveal(screen, 0, 260, 10);
  const command = $(".boot-command span:last-child");
  animate(command, [{width:"0px"}, {width:command.offsetWidth+"px"}], 70, 470,
    {easing:"steps("+command.textContent.length+")"});
  document.querySelectorAll(".boot-step").forEach((line,i)=>{
    reveal(line, 450+i*235, 270, 6);
    animate(line.querySelector("svg"), [{opacity:0, scale:.5}, {opacity:1, scale:1}], 600+i*235, 245);
  });
  reveal($(".boot-welcome"), 1220, 270, 6);

  // The landscape uses this animation's progress to time the lights and shoreline.
  animate(canvas, [{opacity:0},{opacity:1,offset:.53},{opacity:1}], 590, 1860,
    {id:"aurora-rise", easing:"linear"});
  animate($("#skip-intro"), [{opacity:1,visibility:"visible"},{opacity:0,visibility:"hidden"}], 1770, 330);
  animate(log, [{opacity:1},{opacity:0,translate:"0 -13px"}], 1700, 275);
  animate(screen, [
    {width:width+"px", height:height+"px", transform:"translate("+dx+"px,"+dy+"px)"},
    {width:"100%", height:"100%", transform:"none"}
  ], 1670, 780);
  reveal($("header"), 1690, 650, -11);
  reveal($(".screen-body"), 1930, 480);
  reveal($(".shortcuts"), 2240, 330, 6);
  document.querySelectorAll(".intro > *").forEach((row,i)=>reveal(row, 2080+i*55, 480, 17));
  reveal($(".counter"), 2280, 390, -11);
  reveal($(".current-view"), 2380, 340, -11);
  reveal($(".hint"), 2480, 320).onfinish = finish;
}
if (root.dataset.intro === "pending") document.fonts.ready.then(startIntro);

// On disk the standalone version keeps the curated list and direct email link.
if (document.body.dataset.server === "true") {
  const contact = $("#contact-dialog");
  const form = $("#message-form");
  const result = $("#form-status");
  const submit = form.querySelector("button");
  const done = $("#form-done");
  $("#inbox-link").hidden = document.body.dataset.owner !== "true";
  $("#open-message").hidden = false;
  $("#email").classList.replace("primary","secondary");
  $("#email svg").remove();
  $("#open-message").onclick = () => {
    if (form.hidden) {
      form.hidden = false;
      done.hidden = true;
      result.textContent = "";
      $("#message-title").textContent = "Send a message";
    }
    contact.showModal();
  };
  done.onclick = $(".close-form").onclick = () => contact.close();
  form.addEventListener("submit",async event=>{
    event.preventDefault();
    if (submit.disabled) return;
    const post = Object.fromEntries(new FormData(form));
    result.textContent = "";
    submit.disabled = true;
    submit.querySelector("span").textContent = "Sending…";
    try {
      const response = await fetch("/api/contact",{
        method:"POST", headers:{"Content-Type":"application/json"},
        body:JSON.stringify(post),signal:AbortSignal.timeout(15000)
      });
      const receipt = await response.json();
      if (!response.ok || !receipt.saved) {
        result.textContent = receipt.error || "Please try again.";
        return;
      }
      form.reset();
      form.hidden = true;
      done.hidden = false;
      $("#message-title").textContent = "Message received";
      result.textContent = "Thanks for getting in touch. Your message is in my inbox.";
      done.focus();
    } catch {
      result.textContent = "I couldn’t confirm delivery. Please try again or use the email link.";
    } finally {
      submit.disabled = false;
      submit.querySelector("span").textContent = "Send message";
    }
  });

  // Only add new GitHub records. Never interpret GitHub text as markup.
  fetch("/api/projects").then(r=>r.ok?r.json():null).then(data=>{
    if (!Array.isArray(data?.projects)) return;
    const known = new Set(projects.map(p=>p.repo?.toLowerCase()));
    const additions = data.projects.filter(p=>typeof p.repo==="string" && /^[a-z0-9_.-]{1,100}$/i.test(p.repo) && !known.has(p.repo.toLowerCase()));
    if (additions.length) {
      projects.push(...additions);
      renderProjects();
    }
  }).catch(()=>{ /* The offline list is already visible. */ });
}

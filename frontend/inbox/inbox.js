try { if (localStorage.getItem("aviraj-theme") === "light") document.documentElement.dataset.theme = "light"; } catch {}
const statusLine = document.querySelector("#inbox-status");
const more = document.querySelector("#more");
const messages = document.querySelector("#messages");
let before = null;

function messageCard(data) {
  const article = document.createElement("article");
  const name = document.createElement("h3");
  name.textContent = data.name;
  const time = document.createElement("time");
  const date = new Date(data.created_at);
  time.dateTime = date.toISOString();
  time.textContent = date.toLocaleString(undefined,{dateStyle:"medium",timeStyle:"short"});
  const address = document.createElement("a");
  address.href = "mailto:"+data.email;
  address.textContent = data.email;
  const text = document.createElement("p");
  text.textContent = data.message;
  article.append(time,name,address,text);
  return article;
}

async function retrieve() {
  more.disabled = true;
  try {
    const response = await fetch("/api/inbox"+(before?"?before="+before:""),{cache:"no-store"});
    if (!response.ok) throw new Error();
    const result = await response.json();
    messages.append(...result.messages.map(messageCard));
    before = result.next;
    more.hidden = before === null;
    more.textContent = "Load older messages";
    statusLine.textContent = messages.childElementCount ? "Newest messages first. Select an email address to reply." :
      "No messages yet. Notes sent through your contact form will appear here.";
  } catch {
    statusLine.textContent = "Couldn’t load the inbox. Check your connection and owner sign-in.";
    more.hidden = false;
    more.textContent = "Try again";
  } finally {more.disabled=false;}
}
more.addEventListener("click",retrieve);
retrieve();
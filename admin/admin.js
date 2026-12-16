const $ = (s) => document.querySelector(s);
const icon = (name) =>
  `<svg class="icon" aria-hidden="true"><use href="assets/icons.svg?v=profile-1#${name}"/></svg>`;
const escapeText = (text) => {
  const node = document.createElement("span");
  node.textContent = text;
  return node.innerHTML;
};
const profile = () => demoSession.read().profile;
const theme = matchMedia("(prefers-color-scheme: light)");
const key = "nrb.adminDemo";
const sections = ["Users", "Announcements", "Activity log"];
let view = 0,
  query = "",
  status = "All";
const members = [
  "Nova",
  "Ryzen",
  "Kairo",
  "Eclipse",
  "Vanta",
  "Orion",
  "Zenith",
  "Sora",
  "Atlas",
  "Mira",
  "Neko",
  "Aster",
].map((name, i) => ({
  name,
  id: 1042 - i,
  online: [0, 1, 3, 7, 9].includes(i),
  days: [0, 1, 2, 4, 8, 9, 13, 16, 19, 24, 28, 30][i],
}));
const read = () =>
  JSON.parse(
    localStorage.getItem(key) || '{"suspended":[1037],"posts":[],"log":[]}',
  );
let data = read();
const state = (user) =>
  data.suspended.includes(user.id)
    ? "Suspended"
    : user.online
      ? "Online"
      : "Offline";
const date = (time) =>
  new Date(time).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
const waves = Array.from(
  { length: 26 },
  (_, i) =>
    `<path d="M0 ${100 + i * 2} C170 ${-80 + i * 7}, 300 ${240 - i * 6}, 500 ${i * 5 - 25}"/>`,
).join("");
document.body.innerHTML = `
<header><div class="top between">
 <div class="row"><img alt="NRB" src="assets/nrb-light.svg" width="65"><span>× Admin</span></div>
 <div class="row"><button id="theme" aria-label="Switch theme"></button><a href="home/">Dashboard ${icon("ArrowUpRight")}</a></div>
</div></header>
<main>
 <article class="welcome">
  <svg viewBox="0 0 500 165" preserveAspectRatio="none" aria-hidden="true">${waves}</svg>
  <div class="row"><span class="tile">${icon("PanelLeft")}</span> Local demo</div>
  <h1>Admin panel</h1>
  <p>Changes affect sample users and announcements in this browser only.</p>
 </article>
 <section class="stats" aria-label="Overview"></section>
 <div class="tabs">${sections.map((s, i) => `<button data-tab="${i}">${icon(["Users", "Bell", "History"][i])}${s}</button>`).join("")}</div>
 <article id="workspace"></article>
</main>
<dialog aria-labelledby="modal-title"></dialog>
<div id="feedback" role="status"></div>`;
const dialog = $("dialog");
function applyTheme() {
  const p = profile();
  const light =
    p.theme === "system"
      ? theme.matches
      : p.theme
        ? p.theme === "light"
        : p.light;
  document.body.classList.toggle("light", !!light);
  $("#theme").innerHTML = icon(light ? "Moon" : "Sun");
}
$("#theme").onclick = () => {
  demoSession.update({
    profile: {
      ...profile(),
      theme: document.body.classList.contains("light") ? "dark" : "light",
    },
  });
  applyTheme();
};
theme.addEventListener("change", applyTheme);
function stats() {
  $(".stats").innerHTML = [
    ["Users", "Users", members.length, "violet"],
    [
      "Activity",
      "Online",
      members.filter((u) => state(u) === "Online").length,
      "aqua",
    ],
    ["EyeOff", "Suspended", data.suspended.length, "rose"],
    ["Bell", "Published", data.posts.length, "amber"],
  ]
    .map(
      ([symbol, title, value, tone]) =>
        `<article style="--accent:var(--${tone})"><div class="row"><span class="tile">${icon(symbol)}</span>${title}</div><strong>${value}</strong></article>`,
    )
    .join("");
}
function rows() {
  const items = members.filter(
    (u) =>
      (status === "All" || status === state(u)) &&
      (u.name.toLowerCase().includes(query.trim().toLowerCase()) ||
        ("#" + u.id).includes(query.trim())),
  );
  $("#rows").innerHTML =
    items
      .map(
        (u) => `<div class="member item">
  <div class="row"><span class="avatar" style="--h:${(u.id * 43) % 360}"><i></i></span><div><b>${u.name}</b><span>#${u.id}</span></div></div>
  <span class="badge ${state(u)}">${state(u)}</span>
  <span class="joined">Joined ${u.days === 0 ? "today" : u.days === 1 ? "yesterday" : u.days + " days ago"}</span>
  <button data-user="${u.id}" aria-label="Manage ${u.name}">Manage ${icon("ArrowRight")}</button>
 </div>`,
      )
      .join("") || '<p class="empty">No matching users.</p>';
}
function render() {
  stats();
  document.querySelectorAll("[data-tab]").forEach((el, i) => {
    el.classList.toggle("active", i === view);
    el.setAttribute("aria-pressed", i === view);
  });
  const workspace = $("#workspace");
  if (view === 0) {
    workspace.innerHTML = `<div class="filters">
   <label>${icon("Search")}<input type="search" placeholder="Search username or ID" aria-label="Search users"></label>
   <select aria-label="Filter by status">${["All", "Online", "Offline", "Suspended"].map((s) => `<option value="${s}">${s === "All" ? "All statuses" : s}</option>`).join("")}</select></div>
   <div id="rows"></div>`;
    const input = $(".filters input"),
      select = $(".filters select");
    input.value = query;
    select.value = status;
    input.oninput = () => {
      query = input.value;
      rows();
    };
    select.onchange = () => {
      status = select.value;
      rows();
    };
    rows();
  } else if (view === 1) {
    workspace.innerHTML =
      `<div class="between"><h3>Announcements</h3><button class="primary" data-new>${icon("Plus")}New post</button></div>` +
      (data.posts
        .map(
          (p, index) =>
            `<div class="item"><div class="between"><b>${escapeText(p.title)}</b><button data-remove="${index}" aria-label="Remove announcement">${icon("Trash2")}</button></div><p>${escapeText(p.body)}</p><time>${date(p.time)}</time></div>`,
        )
        .join("") ||
        '<p class="empty">Publish a local announcement to see it in the dashboard bell.</p>');
  } else {
    workspace.innerHTML =
      "<h3>Activity log</h3>" +
      (data.log
        .map(
          (entry) =>
            `<div class="item between"><span>${escapeText(entry.action)}</span><time>${date(entry.time)}</time></div>`,
        )
        .join("") ||
        '<p class="empty">Your admin actions will appear here.</p>');
  }
}
let timer;
function commit(action) {
  data.log.unshift({ action, time: Date.now() });
  data.log.length = Math.min(data.log.length, 100);
  localStorage.setItem(key, JSON.stringify(data));
  render();
  $("#feedback").textContent = action;
  clearTimeout(timer);
  timer = setTimeout(() => ($("#feedback").textContent = ""), 3000);
}
function promptAction(title, html, submit, apply) {
  dialog.innerHTML = `<h2 id="modal-title">${escapeText(title)}</h2><form>${html}<div class="right"><button type="button" id="cancel">Cancel</button><button class="confirm">${submit}</button></div></form>`;
  $("#cancel").onclick = () => dialog.close();
  dialog.querySelector("form").onsubmit = (e) => {
    e.preventDefault();
    data = read();
    const action = apply(new FormData(e.target));
    dialog.close();
    if (action) commit(action);
  };
  dialog.showModal();
}
document.querySelector("main").onclick = (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  const d = btn.dataset;
  if (d.tab !== undefined) {
    view = Number(d.tab);
    render();
    return;
  }
  if (d.user) {
    const u = members.find((u) => u.id === Number(d.user));
    const suspend = state(u) !== "Suspended";
    promptAction(
      u.name + " · #" + u.id,
      `<p>${suspend ? "Suspend" : "Restore"} this sample user in the local demo?</p>`,
      suspend ? "Suspend" : "Restore",
      () => {
        if (suspend === data.suspended.includes(u.id)) return;
        if (suspend) data.suspended.push(u.id);
        else data.suspended = data.suspended.filter((id) => id !== u.id);
        return (suspend ? "Suspended " : "Restored ") + u.name;
      },
    );
  }
  if (d.new !== undefined) {
    promptAction(
      "New announcement",
      `<label>Title<input name="title" required maxlength="70" autofocus></label><label>Message<textarea name="message" rows="4" required maxlength="500"></textarea></label><p>Visible only in this browser.</p>`,
      "Publish",
      (fields) => {
        const title = fields.get("title").trim(),
          body = fields.get("message").trim();
        data.posts.unshift({
          id: crypto.randomUUID(),
          title,
          body,
          time: Date.now(),
        });
        return "Published “" + title + "”";
      },
    );
    dialog
      .querySelectorAll("input,textarea")
      .forEach(
        (field) =>
          (field.oninput = () =>
            field.setCustomValidity(
              field.value.trim() ? "" : "Enter some text.",
            )),
      );
  }
  if (d.remove) {
    const post = data.posts[Number(d.remove)];
    promptAction(
      "Remove announcement?",
      `<p>${escapeText(post.title)}</p>`,
      "Remove",
      () => {
        data.posts = data.posts.filter((p) => p.id !== post.id);
        return "Removed “" + post.title + "”";
      },
    );
  }
};
window.addEventListener("storage", (e) => {
  if (e.key === key) {
    data = read();
    render();
  }
  if (demoSession.active && e.key === demoSession.key(demoSession.username))
    applyTheme();
});
applyTheme();
render();

const $ = (q) => document.querySelector(q),
  main = $("main"),
  dialog = $("dialog");
const icon = (n) =>
  `<svg class="icon" aria-hidden="true"><use href="assets/icons.svg?v=profile-1#${n}"/></svg>`;
const button = (i, a, t = "", c = "") =>
  `<button class="${c}" onclick="${a}" title="${t || i}" aria-label="${t || i}">${icon(i)}${t}</button>`;
const pages = [
    "Home",
    "Global statistics",
    "Scripts",
    "AutoJoiner",
    "History",
    "Settings",
  ],
  icons = ["House", "Globe", "CodeXml", "Users", "History", "Settings"];
// Resolve relative to the script so project pages also work under /dashboard/.
const root = new URL(".", document.currentScript.src);
const base = document.querySelector("base") || document.createElement("base");
base.href = root.href;
if (!base.isConnected) document.head.prepend(base);
const routes = [
  "home",
  "global-statistics",
  "scripts",
  "autojoiner",
  "history",
  "settings",
];
function currentPage() {
  const section = location.pathname.slice(root.pathname.length).split("/")[0];
  return Math.max(0, routes.indexOf(section));
}
let page = currentPage(),
  tab = ["2", "Visual"].includes(sessionStorage.getItem("nrb.tab"))
    ? "Visual"
    : "Send items",
  game = "All games",
  ranges = [30, 30, 30],
  users = ["NRB", "Ryzen"],
  split = false,
  extra = "None",
  token = "",
  scriptId = demoScriptId(),
  sort = 0,
  query = sessionStorage.getItem("nrb.query") || "",
  latestUpdate = latestAnnouncement();
let profile = JSON.parse(localStorage.nova || '{"Nickname":"nullstrix"}');
if (!/^\w{1,20}$/.test(profile.Nickname)) profile.Nickname = "nullstrix";
function save() {
  localStorage.nova = JSON.stringify(profile);
  render();
}
function avatar(j) {
  return `<span class="avatar" style="--h:${[219, 292, 32, 158, 345, 190][j % 6]}"><i></i></span>`;
}
function toggleMenu() {
  $("output").replaceChildren();
  document.body.classList.toggle("wide");
}
let historyIndex = history.state?.nrbIndex ?? 0;
function go(i, navigatingBack = false) {
  if (page !== i && !edits.hidden) return guardChanges(() => go(i));
  if (!navigatingBack && page !== i) {
    history.pushState(
      { nrbIndex: ++historyIndex },
      "",
      new URL(routes[i] + "/", root),
    );
  }
  accountPanel.hidePopover();
  document.title = "NRB × " + pages[i];
  $("output").replaceChildren();
  page = i;
  sessionStorage.setItem("nrb.section", routes[i]);
  dialog.close();
  document.body.classList.remove("wide");
  render();
  scrollTo(0, 0);
}
function toast(message, warning = false) {
  const host = $("output");
  const card = document.createElement("div");
  card.className = warning ? "notice warning" : "notice";
  card.innerHTML = `<span class="tile">${warning ? icon("Bell") : '<svg class="icon" viewBox="0 0 24 24"><path d="m5 12 5 5L20 7"/></svg>'}</span><div><b>${warning ? "Attention" : "Success"}</b><div class="message"></div></div><button aria-label="Dismiss">${icon("X")}</button><i></i>`;
  card.querySelector(".message").textContent = message;
  host.replaceChildren(card);
  const dismiss = () => card.remove();
  card.querySelector("button").onclick = dismiss;
  const bar = card.querySelector("i");
  const timer = bar.animate(
    [{ transform: "scaleX(1)" }, { transform: "scaleX(0)" }],
    { duration: 4500, fill: "forwards" },
  );
  timer.onfinish = dismiss;
  card.onmouseenter = () => timer.pause();
  card.onmouseleave = () => timer.play();
  card.onfocusin = () => timer.pause();
  card.onfocusout = () => timer.play();
}
function modal(s) {
  dialog.classList.remove("updates");
  dialog.innerHTML = button("X", "dialog.close()", "", "close") + s;
  dialog.setAttribute("aria-label", dialog.querySelector("h2").textContent);
  if (!dialog.open) dialog.showModal();
  dialog.querySelector("[autofocus], input")?.focus();
}
dialog.addEventListener("click", (e) => {
  const r = dialog.getBoundingClientRect();
  if (
    e.target === dialog &&
    (e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom)
  )
    dialog.close();
});
document.addEventListener(
  "click",
  (e) => {
    if (
      document.body.classList.contains("wide") &&
      !e.target.closest("aside,.menu")
    ) {
      document.body.classList.remove("wide");
      e.preventDefault();
      e.stopPropagation();
    }
  },
  true,
);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") document.body.classList.remove("wide");
});
function confirmAction(title, message, action) {
  modal(
    `<h2>${title}?</h2><p>${message}</p><div class="right"><button autofocus onclick="dialog.close()">Cancel</button><button class="confirm">Confirm</button></div>`,
  );
  dialog.querySelector(".confirm").onclick = () => {
    dialog.close();
    action();
  };
}
function demoScriptId() {
  return crypto
    .getRandomValues(new Uint32Array(1))[0]
    .toString(16)
    .padStart(8, "0");
}
function regenerate(kind) {
  const script = kind === "script";
  const label = script ? "AutoJoiner script" : "access token";
  async function replace() {
    if (script) scriptId = demoScriptId();
    else {
      const next = "demo-" + crypto.randomUUID();
      localStorage.setItem("nrb.tokenHash", await demoSession.digest(next));
      token = next;
    }
    render();
    toast(script ? "Script regenerated" : "Access token ready");
  }
  if (!script && !localStorage.getItem("nrb.tokenHash")) return replace();
  confirmAction(
    "Regenerate " + label,
    "This will replace the current demo " + label + ".",
    replace,
  );
}
const names = [
  "Vortex",
  "Lunaris",
  "Ace",
  "Shadow",
  "Pixel",
  "Blaze",
  "Kairo",
  "Zenith",
];
const money = (x) =>
  "$" +
  x.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
const date = (i = 0) => {
  let d = new Date();
  d.setDate(d.getDate() - i);
  return d;
};
const iso = (d) => d.toLocaleDateString("sv-SE");
const short = (d) =>
  d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
let seed = 47;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
let hits = [];
function addHit(time) {
  let id = hits.length + 1000,
    j = Math.floor(rand() * 8);
  hits.unshift({
    time,
    id,
    j,
    name: names[j],
    uid: 782122 + j,
    hw: "HW-" + (772 + j),
    price: Math.round((3 + rand() ** 3 * 105) * 100) / 100,
  });
}
for (let i = 179; i >= 0; i--) {
  let n = Math.floor(3 + rand() * 17 + (i < 15 ? 6 : 0));
  for (let k = 0; k < n; k++) {
    let d = date(i);
    d.setHours(0, 0, 0, 0);
    addHit(+d + ((i ? 86400000 : Date.now() - d) * k) / n);
  }
}
const total = (a) => a.reduce((s, h) => s + h.price, 0);
function period(i, prev = false) {
  let r = ranges[i],
    end = typeof r == "number" ? iso(date()) : r[1],
    start = typeof r == "number" ? iso(date(r - 1)) : r[0];
  let n = 1 + (Date.parse(end) - Date.parse(start)) / 86400000;
  let from = new Date(start + "T00:00");
  if (prev) from.setDate(from.getDate() - n);
  let to = new Date(from);
  to.setDate(to.getDate() + n);
  return { n, from, list: hits.filter((h) => h.time >= from && h.time < to) };
}
const mm2Icon =
  '<img class="game-icon" src="assets/mm2.svg?v=2" alt="" width="23" height="23">';
function select(items, value, action, i = "") {
  const leading =
    items[value] === "Murder Mystery 2" ? mm2Icon : i ? icon(i) : "";
  return `<label class="select">${leading}${items[value]}${icon("ChevronDown")}<select aria-label="${i || "Chart period"}" onchange="${action}">${items.map((s, k) => `<option ${k == value ? "selected" : ""}>${s}</option>`).join("")}</select></label>`;
}
function range(i) {
  let r = ranges[i],
    k = [7, 30, 90].indexOf(r);
  return select(
    [
      ...[7, 30, 90].map((x) => "Last " + x + " days"),
      ...(k < 0
        ? [r.map((x) => short(new Date(x + "T00:00"))).join(" – ")]
        : []),
      "Custom",
    ],
    k < 0 ? 3 : k,
    "changeRange(" + i + ",this.selectedIndex)",
    i ? "" : "CalendarDays",
  );
}
function changeRange(i, k) {
  function apply(r) {
    if (i) ranges[i] = r;
    else ranges.fill(r);
    dialog.close();
    render();
  }
  if (k < 3) return apply([7, 30, 90][k]);
  render();
  modal(
    `<h2>Custom dates</h2><form>From<input type="date" required value="${iso(date(6))}" max="${iso(date())}">To<input type="date" required value="${iso(date())}" max="${iso(date())}"><div class="right"><button type="button" onclick="dialog.close()">Cancel</button><button class="confirm">Save</button></div></form>`,
  );
  $("form").onsubmit = (e) => {
    e.preventDefault();
    let [a, b] = e.target.elements;
    if (a.value > b.value) {
      a.setCustomValidity("Choose an earlier start date");
      a.reportValidity();
      a.setCustomValidity("");
      return;
    }
    apply([a.value, b.value]);
  };
}
function trend(a, b) {
  let v = b ? (a / b - 1) * 100 : 0;
  return `<small class="${v < 0 ? "negative" : ""}" title="Compared with previous period">${icon("TrendingUp")}${v > 0 ? "+" : ""}${v.toFixed(1)}%</small>`;
}
function series(i) {
  let { n, from, list } = period(i),
    len = Math.min(n, 180),
    b = Array.from({ length: len }, (_, j) => {
      let d = new Date(from);
      d.setDate(d.getDate() + Math.ceil((j * n) / len));
      return { d, sum: 0, count: 0 };
    });
  for (let h of list) {
    let x = b.findLast((v) => v.d <= h.time);
    x.sum += h.price;
    x.count++;
  }
  return b;
}
function line(values, id, mini = false) {
  if (values.length === 1) values = [...values, ...values];
  let max = Math.max(...values, 1),
    w = mini ? 110 : 500,
    h = mini ? 42 : 178;
  let pts = values.map((v, j) => [
    (j * w) / (values.length - 1 || 1),
    h - (h * v) / max,
  ]);
  let d = "M" + pts[0];
  pts.slice(1).forEach(([x, y], j) => {
    let [a, b] = pts[j],
      c = (x + a) / 2;
    d += " C" + [c, b, c, y, x, y];
  });
  return `<svg class="${mini ? "spark" : "plot"}" viewBox="0 -5 ${w} ${h + 6}" preserveAspectRatio="none"><defs><linearGradient id="g${id}" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".38"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs><path d="${d} L${w} ${h} H0Z" fill="url(#g${id})"/><path d="${d}" stroke="currentColor" stroke-width="${mini ? 2 : 3}" fill="none"/>${mini ? "" : `<circle cx="${pts.at(-1)[0]}" cy="${pts.at(-1)[1]}" r="5" fill="currentColor" stroke="white" stroke-width="2"/>`}</svg>`;
}
const colors = ["var(--aqua)", "var(--lime)", "var(--violet)", "var(--amber)"];
function stats(global = false) {
  let m = global ? 84 : 1;
  let metrics = (a) => [
    money(total(a) * m),
    (a.length * m).toLocaleString("en-US"),
    money(total(a) / (a.length || 1)),
    money(Math.max(0, ...a.map((x) => x.price))),
  ];
  let a = period(0).list,
    b = period(0, true).list,
    data = series(0);
  return (
    '<div class="stats">' +
    metrics(a)
      .map((v, i) => {
        let num = (s) => Number(s.replace(/[$,]/g, ""));
        return `<article style="--accent:${colors[i]}"><div class="row"><i class="tile">${icon(["Wallet", "Zap", "Crosshair", "Gem"][i])}</i>${["Total Earned", "Total Hits", "Average Hit", "Biggest Hit"][i]}</div><strong>${v}</strong>${trend(num(v), num(metrics(b)[i]))}${line(
          data
            .slice(-14)
            .map(
              (o, j) =>
                [
                  o.sum,
                  o.count,
                  o.sum / (o.count || 1),
                  Math.max(0, ...a.slice(j * 5, j * 5 + 5).map((x) => x.price)),
                ][i],
            ),
          i,
          true,
        )}</article>`;
      })
      .join("") +
    "</div>"
  );
}
function chart(i) {
  const data = series(i),
    earnings = i === 1,
    title = earnings ? "Earnings" : "Hits";
  const values = data.map((d) => (earnings ? d.sum : d.count));
  const lo = Math.min(...values),
    hi = Math.max(...values);
  const padding = Math.max(1, (hi - lo) * 0.12);
  const bottom = Math.max(0, Math.floor(lo - padding));
  const top = bottom + 2 * Math.ceil((hi + padding - bottom) / 2);
  const x = (j) => (values.length === 1 ? 50 : (100 * j) / (values.length - 1));
  const y = (v) => (100 * (top - v)) / (top - bottom);
  const points = values.map((v, j) => x(j) + "," + y(v)).join(" ");
  const last = values.length - 1;
  const ticks = Array.from(
    new Set([0, Math.round(last / 3), Math.round((last * 2) / 3), last]),
  );
  const fmt = (v) => (earnings ? money(v) : String(v));
  const axis = (v) =>
    (earnings ? "$" : "") +
    v.toLocaleString("en-US", {
      notation: "compact",
      maximumFractionDigits: 1,
    });
  return `<article class="chart" style="--accent:${colors[i - 1]}">
 <div class="chart-head"><h3><span class="tile">${icon(earnings ? "Wallet" : "Zap")}</span>${title}</h3>
 </div>
 <div class="periods">${[7, 30, 90, "Custom"].map((n, k) => `<button aria-pressed="${k === 3 ? Array.isArray(ranges[i]) : ranges[i] === n}" onclick="changeRange(${i},${k})">${k === 3 ? n : n + " days"}</button>`).join("")}</div>
 <div class="graph" style="--x:${x(last)}%;--y:${y(values[last])}%">
 ${[top, (top + bottom) / 2, bottom].map((v, k) => `<div class="gridline" style="top:${50 * k}%"><span>${axis(v)}</span></div>`).join("")}
 <svg class="plot" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
 <defs><linearGradient id="area${i}" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".38"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>
 ${last ? `<polygon points="0,100 ${points} 100,100" fill="url(#area${i})"/><polyline points="${points}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>` : ""}</svg>
 ${data.map((d, j) => `<i class="point" data-date="${short(d.d)}" data-value="${fmt(values[j])}" style="left:${x(j)}%;top:${y(values[j])}%"></i>`).join("")}
 <div class="guide"></div><div class="marker"></div>
 <div class="tip"><span>${short(data[last].d)}</span><b>${fmt(values[last])}</b></div>
 <div class="labels">${ticks.map((j) => `<span style="left:${x(j)}%;transform:translateX(-${x(j)}%)">${short(data[j].d)}</span>`).join("")}</div>
 <input type="range" min="0" max="${last}" value="${last}" aria-label="${title} by date" aria-valuetext="${short(data[last].d)} ${fmt(values[last])}" oninput="inspectPoint(this)" onpointermove="inspectPoint(this,event)" onpointerdown="inspectPoint(this,event)">
 </div></article>`;
}
// Interpolate both series at every bend so changing the period keeps the line continuous.
function sampleHeight(heights, x) {
  const pos = x * (heights.length - 1);
  const i = Math.floor(pos);
  return heights[i] + ((heights[i + 1] ?? heights[i]) - heights[i]) * (pos - i);
}

function animateChart(graph, previous) {
  if (reducedMotion.matches) return;
  const points = [...graph.querySelectorAll(".point")];
  const line = graph.querySelector("polyline");
  const area = graph.querySelector("polygon");
  const heights = points.map((p) => parseFloat(p.style.top));
  const old = previous
    ? [...previous.querySelectorAll(".point")].map((p) =>
        parseFloat(p.style.top),
      )
    : [];
  const initial = !old.length;
  if (
    !initial &&
    old.length === heights.length &&
    heights.every((y, i) => y === old[i])
  )
    return;
  const duration = initial ? 950 : 460;
  const options = { duration, fill: "backwards", easing: "ease-out" };
  if (initial) {
    graph
      .querySelector(".plot")
      .animate(
        [
          { clipPath: "inset(-10% 100% -10% -5%)" },
          { clipPath: "inset(-10% -1% -10% -5%)" },
        ],
        { ...options, easing: "linear" },
      );
    area?.animate([{ opacity: 0 }, { opacity: 1 }], options);
    points.forEach((point, i) =>
      point.animate(
        [
          { opacity: 0, scale: 0.3 },
          { opacity: 1, scale: 1 },
        ],
        { ...options, duration: 190, delay: (duration * i) / points.length },
      ),
    );
  } else if (line) {
    const fractions = (a) => a.map((_, i) => i / Math.max(1, a.length - 1));
    const xs = [...new Set([...fractions(old), ...fractions(heights)])].sort(
      (a, b) => a - b,
    );
    const bends = xs.map((x) => [
      100 * x,
      sampleHeight(old, x),
      sampleHeight(heights, x),
    ]);
    const target = line.getAttribute("points");
    const started = performance.now();
    function frame(now) {
      if (!graph.isConnected) return;
      const progress = Math.min(1, Math.max(0, (now - started) / duration));
      const done =
        progress === 1 || reducedMotion.matches || graph.dataset.interacting;
      const path = done
        ? target
        : bends
            .map(([x, a, b]) => x + "," + (b + (a - b) * (1 - progress) ** 3))
            .join(" ");
      line.setAttribute("points", path);
      area.setAttribute("points", "0,100 " + path + " 100,100");
      if (!done) requestAnimationFrame(frame);
    }
    frame(started);
    graph.querySelectorAll(".point,.marker").forEach((point) => {
      const x =
        parseFloat(point.style.left || graph.style.getPropertyValue("--x")) /
        100;
      point.animate([{ top: sampleHeight(old, x) + "%" }, {}], {
        ...options,
        easing: "cubic-bezier(.333,1,.667,1)",
      });
    });
  }
  if (initial || !line) {
    graph.querySelectorAll(".marker,.guide,.tip").forEach((el) =>
      el.animate([{ opacity: 0 }, { opacity: getComputedStyle(el).opacity }], {
        ...options,
        duration: 220,
        delay: initial && line ? duration - 120 : 0,
      }),
    );
  }
}
function inspectPoint(input, event, interactive = true) {
  const graph = input.parentElement;
  if (interactive && !graph.dataset.interacting) {
    graph.dataset.interacting = "true";
    graph.getAnimations({ subtree: true }).forEach((a) => a.finish());
  }
  if (event && !event.isPrimary) return;
  if (event?.type === "pointerdown") {
    // Use the full plot width instead of the native slider's shorter track.
    event.preventDefault();
    input.setPointerCapture(event.pointerId);
    input.focus({ preventScroll: true });
  }
  if (event) {
    const rect = graph.getBoundingClientRect();
    input.value = Math.round(
      ((event.clientX - rect.left) * input.max) / rect.width,
    );
  }
  const index = input.valueAsNumber;
  if (graph.lastIndex === index) return;
  const now = performance.now();
  const previous = graph.lastIndex ?? Number(input.max);
  const points = graph.getElementsByClassName("point");
  const point = points[index];
  if (interactive && !reducedMotion.matches) {
    const dx =
      ((parseFloat(points[previous].style.left) -
        parseFloat(point.style.left)) *
        graph.clientWidth) /
      100;
    const dy =
      ((parseFloat(points[previous].style.top) - parseFloat(point.style.top)) *
        graph.clientHeight) /
      100;
    const fast =
      Math.abs(dx) > 45 ||
      (Math.abs(dx) > 2 && Math.abs(dx) / (now - graph.lastMove) > 0.85);
    graph.flight?.cancel();
    if (fast) {
      const scale = Math.min(32, Math.abs(dx) * 0.4) / Math.hypot(dx, dy);
      graph.flight = graph.querySelector(".marker").animate(
        [
          { translate: `${dx * scale}px ${dy * scale}px`, filter: "blur(3px)" },
          { translate: "0px 0px", filter: "blur(0px)" },
        ],
        { duration: 75, easing: "ease-out" },
      );
    }
  }
  graph.lastIndex = index;
  graph.lastMove = now;
  graph.style.setProperty("--x", point.style.left);
  graph.style.setProperty("--y", point.style.top);
  graph.querySelector(".tip span").textContent = point.dataset.date;
  graph.querySelector(".tip b").textContent = point.dataset.value;
  input.setAttribute(
    "aria-valuetext",
    point.dataset.date + " " + point.dataset.value,
  );
}
function gameFilter(all = true) {
  return select(
    all ? ["All games", "Murder Mystery 2"] : ["Murder Mystery 2"],
    all && game != "All games" ? 1 : 0,
    "game=this.value;render()",
    "Gamepad2",
  );
}
function timeOfDay(hour) {
  if (hour < 5 || hour >= 23) return "Late night";
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}
function bannerContent(now) {
  const greeting = timeOfDay(now.getHours());
  const description = [
    now.toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    }),
    "Platform activity and leaderboard",
    "Manage usernames and script previews",
    "Manage auto-join settings and receivers",
    "Search and sort your recent hits",
    "Manage your profile, privacy and access",
  ][page];
  const title =
    page === 0
      ? `${greeting}, <b>${profile.stream ? "Streamer" : profile.Nickname}</b>`
      : pages[page];
  return `<div class="hero-content"><div class="hero-copy"><h1>${title}</h1><p>${description}</p></div></div>`;
}
function banner() {
  const now = new Date();
  return `<section class="banner" data-time="${now.toDateString() + timeOfDay(now.getHours())}"><canvas aria-hidden="true"></canvas>${bannerContent(now)}</section>`;
}
function updateGreeting() {
  if (page !== 0) return;
  const now = new Date();
  const key = now.toDateString() + timeOfDay(now.getHours());
  const hero = $(".banner");
  if (hero.dataset.time !== key) {
    hero.querySelector(".hero-content").outerHTML = bannerContent(now);
    hero.dataset.time = key;
  }
}
function home(global) {
  return `${banner()}
<div class="between heading"><h2>${global ? "Platform overview" : "Overview"}</h2><div class="row">${gameFilter()}${range(0)}</div></div>
<div id="metrics">${stats(global)}</div>
${global ? leader() : `<div class="pair">${chart(1)}${chart(2)}</div><article><div class="between"><h3>${icon("History")}Recent hits</h3><button onclick="go(4)">View all ${icon("ArrowRight")}</button></div><div id="recent">${table(period(0).list.slice(0, 5))}</div></article>`}`;
}
function table(list) {
  return `<div class="scroll"><table><thead><tr><th>Username</th><th>Game</th><th>Hit ID</th>${page === 4 ? "<th>User ID</th><th>HWID</th>" : ""}<th>Time</th><th>Value</th></tr></thead><tbody>${list.map((h) => `<tr><td><div class="row">${avatar(h.j)}${profile.stream ? "Hidden" : h.name}</div></td><td><div class="row">${mm2Icon}Murder Mystery 2</div></td><td>#${h.id}</td>${page === 4 ? "<td>" + h.uid + "</td><td>" + h.hw + "</td>" : ""}<td>${short(new Date(h.time))}, ${new Date(h.time).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}</td><td>${money(h.price)}</td></tr>`).join("")}</tbody></table></div>${list.length ? "" : "No hits found"}`;
}
function leader() {
  return (
    "<article><h3>" +
    icon("Trophy") +
    "Leaderboard</h3>" +
    [
      ...names,
      ...(profile.hide ? [] : [profile.stream ? "Streamer" : profile.Nickname]),
    ]
      .map((name, i) => ({ name, i, v: total(period(0).list) * (9 - i) }))
      .map(
        ({ name, i, v }) =>
          `<div class="between item"><div class="row">#${i + 1} ${avatar(i)}${name}</div>${money(v)}</div>`,
      )
      .join("") +
    "</article>"
  );
}

function historyList() {
  return table(
    hits
      .filter((h) =>
        [h.id, h.name, h.uid, h.hw]
          .join(" ")
          .toLowerCase()
          .includes(query.toLowerCase().replace(/^#/, "")),
      )
      .sort(
        (a, b) =>
          [
            b.time - a.time,
            a.time - b.time,
            b.price - a.price,
            a.price - b.price,
          ][sort],
      )
      .slice(0, limit),
  );
}
let limit = 50;
function historyPage() {
  return `<article><div class="between"><input id="query" placeholder="Search hit ID, username, user ID or HWID" oninput="query=this.value;results.innerHTML=historyList()">${select(["Newest", "Oldest", "Price descending", "Price ascending"], sort, "sort=this.selectedIndex;render()")}</div><div id="results">${historyList()}</div><button onclick="limit+=50;results.innerHTML=historyList()">Show more</button></article>`;
}
function addSparkles(block) {
  const count = Math.min(
    150,
    Math.ceil((block.clientWidth * block.clientHeight) / 800),
  );
  const layer = document.createElement("div");
  layer.className = "sparkles";
  layer.setAttribute("aria-hidden", "true");
  for (let i = 0; i < count; i++) {
    const dot = document.createElement("i");
    const size = 2 + Math.random();
    dot.style.width = dot.style.height = size + "px";
    dot.style.left = Math.random() * 100 + "%";
    dot.style.top = Math.random() * 100 + "%";
    dot.style.animationDuration =
      6 + Math.random() * 6 + "s, " + (2 + Math.random() * 3) + "s";
    dot.style.animationDelay = -Math.random() * 12 + "s";
    for (const step of ["a", "b", "c"]) {
      const x = Math.random() * 76 - 38;
      const y = Math.random() * 46 - 23;
      dot.style.setProperty("--" + step, `translate(${x}px, ${y}px)`);
    }
    layer.append(dot);
  }
  block.append(layer);
}
// Render the Lua example as tokens, keeping the copied demo commented out.
function code(title, description) {
  const snippet = document.createElement("code");
  for (const [type, text] of [
    ["comment", "-- "],
    ["builtin", "loadstring"],
    ["punctuation", "("],
    ["string", JSON.stringify(description)],
    ["punctuation", ")"],
  ]) {
    const token = document.createElement("span");
    token.className = "lua-" + type;
    token.textContent = text;
    snippet.append(token);
  }
  return secretCard(title, snippet);
}
function secretCard(title, snippet) {
  return `<article><div class="between"><h3>${icon("CodeXml")}${title}</h3>${button("Copy", "copyDemo(this)", "Copy")}</div><div class="secret">${snippet.outerHTML}<button onclick="this.parentElement.classList.add('open');this.remove()">${icon("Eye")}Click to view</button></div></article>`;
}
async function copyDemo(el) {
  try {
    await navigator.clipboard.writeText(
      el.closest("article").querySelector("code").textContent,
    );
    toast("Demo copied");
  } catch {
    toast("Reveal and select text to copy", true);
  }
}
const endedSessions = new Map(
  JSON.parse(sessionStorage.getItem("nrb.endedSessions") || "[]"),
);
function receiverStats() {
  // Keep the mock assignment stable when new hits are prepended.
  return users.map((user, i) => {
    const name = profile.stream ? "Hidden" : user;
    const ended = endedSessions.get(user);
    if (ended) return { i, name, ...ended, online: false };
    const list = hits.filter((h) => h.id % users.length === i);
    return {
      i,
      name,
      value: total(list),
      count: list.length,
      largest: list.reduce((max, h) => Math.max(max, h.price), 0),
      online: true,
    };
  });
}
function receiverList(onlineOnly) {
  const stats = receiverStats();
  const rows = onlineOnly
    ? stats.filter((r) => r.online)
    : stats.sort((a, b) => b.value - a.value).slice(0, 10);
  return `<article id="${onlineOnly ? "receivers" : "receiver-ranking"}">
    <h3>${icon(onlineOnly ? "Users" : "Trophy")}${onlineOnly ? "Receivers online" : "Receivers leaderboard"} · ${rows.length}</h3>
    ${
      rows
        .map(
          ({ i, name, value, count, online }, rank) =>
            `<div class="item receiver">
        ${onlineOnly ? "" : `<b class="rank">#${rank + 1}</b>`}
        ${avatar(i)}<span class="receiver-name">${name}</span>
        <div class="receiver-totals"><b>${money(value)}</b><span>${count.toLocaleString("en-US")} hits</span></div>
        ${
          onlineOnly
            ? `<button aria-label="Actions for ${name}" onclick="receiverActions(${i})">•••</button>`
            : online
              ? ""
              : `<small>Offline</small>`
        }
      </div>`,
        )
        .join("") ||
      `<p>${onlineOnly ? "No receivers online." : "Add usernames in Send Items to see the leaderboard."}</p>`
    }
  </article>`;
}
function receiverActions(i) {
  const r = receiverStats()[i];
  modal(`<h2>${r.name}</h2><div class="row actions">
    ${button("Eye", `receiverDetails(${i})`, "Details")}
    ${button("LogOut", `endDemoSession(${i})`, "End session")}
  </div>`);
}
function receiverDetails(i) {
  const r = receiverStats()[i];
  modal(`<h2>Receiver details</h2>
    <div class="row item">${avatar(i)}${r.name}</div>
    <div class="between item">Total value<b>${money(r.value)}</b></div>
    <div class="between item">Hits collected<b>${r.count.toLocaleString("en-US")}</b></div>
    <div class="between item">Largest hit<b>${money(r.largest)}</b></div>`);
}
function refreshReceivers() {
  $("#receivers").outerHTML = receiverList(true);
  $("#receiver-ranking").outerHTML = receiverList(false);
}
function endDemoSession(i) {
  const { name, value, count, largest } = receiverStats()[i];
  endedSessions.set(users[i], { value, count, largest });
  sessionStorage.setItem(
    "nrb.endedSessions",
    JSON.stringify([...endedSessions]),
  );
  dialog.close();
  refreshReceivers();
  toast(`Demo session ended for ${name}.`);
}
function join() {
  return (
    code("Your auto-joiner script", "Demo only × AutoJoiner × " + scriptId) +
    receiverList(true) +
    receiveItems()
  );
}
function receiveItems() {
  return (
    `<article>
    <h3>Auto-join</h3>
    <label>Minimum price for auto-join
      <input id="minimum-price" data-field="autoJoinPrice" type="number" inputmode="decimal" min="0" step="any" value="0" aria-describedby="price-help">
    </label>
    <small id="price-help">Set to 0 to disable this filter.</small>
  </article>
  <article><h3>Allowed games</h3>
    <label class="between item"><span class="row">${mm2Icon}Murder Mystery 2</span>
      <input type="checkbox" ${drafts.mm2Disabled ? "" : "checked"} onchange="if(this.checked) delete drafts.mm2Disabled; else drafts.mm2Disabled=true; updateBar()">
    </label>
  </article>` + receiverList(false)
  );
}
const visualChoices = ["Select a script", "MM2 Halloween Farm", "Custom"];
let visualIndex = 0;
function visualScripts() {
  return (
    `<article>
    <div class="between item"><h3>Game</h3>${gameFilter(false)}</div>
    <div class="between item"><h3>Script</h3>${select(visualChoices, visualIndex, "visualIndex=this.selectedIndex;render()", "CodeXml")}</div>
    ${visualIndex === 2 ? field("Raw script link", "https://example.com/demo.lua") : ""}
  </article>` +
    (visualIndex
      ? code("Visual script", visualChoices[visualIndex] + " × Preview only")
      : "")
  );
}
function addUser() {
  let n = pendingUser.trim();
  if (
    !/^\w{1,20}$/.test(n) ||
    users.some((x) => x.toLowerCase() == n.toLowerCase()) ||
    users.length >= 10
  )
    return toast(
      "Use a unique username, up to 20 letters, digits or underscores",
      true,
    );
  users.push(n);
  pendingUser = "";
  render();
  return true;
}
const savedScripts = JSON.parse(sessionStorage.getItem("nrb.scripts") || "{}");
const drafts = { ...savedScripts.fields };
let pendingUser = "",
  pendingNick = profile.Nickname;
const edits = document.createElement("div");
edits.className = "edit-bar";
edits.hidden = true;
edits.innerHTML =
  '<span role="status">You have unsaved changes.</span><button data-discard onclick="finishEdit(false)">Discard</button><button class="confirm" onclick="finishEdit(true)">Save</button>';
document.body.append(edits);

function scriptState() {
  return { users: [...users], split, extra, fields: { ...drafts } };
}
function restoreScripts() {
  users = (savedScripts.users || ["NRB", "Ryzen"])
    .filter((n) => /^\w{1,20}$/.test(n))
    .slice(0, 10);
  split = !!savedScripts.split;
  extra = ["None", "MM2 Halloween Farm", "Custom"].includes(savedScripts.extra)
    ? savedScripts.extra
    : "None";
  pendingUser = "";
}
restoreScripts();
let initialScripts = JSON.stringify(scriptState());
function updateBar() {
  const changed =
    page === 2 || page === 3
      ? pendingUser !== "" || JSON.stringify(scriptState()) !== initialScripts
      : page === 4
        ? query !== (sessionStorage.getItem("nrb.query") || "")
        : page === 5 && pendingNick !== profile.Nickname;
  edits.hidden = !changed;
  if (changed) window.addEventListener("beforeunload", warnOnExit);
  else window.removeEventListener("beforeunload", warnOnExit);
}
function warnOnExit(event) {
  event.preventDefault();
  event.returnValue = true;
}
function guardChanges(proceed) {
  if (edits.hidden) return proceed();
  document.body.classList.remove("wide");
  modal(`<h2>Unsaved changes</h2>
    <p>Save your changes before leaving this tab?</p>
    <div class="right">
      <button data-discard>Discard</button>
      <button class="confirm">Save</button>
    </div>`);
  function resolve(commit) {
    dialog.close();
    finishEdit(commit);
    if (edits.hidden) proceed();
  }
  dialog.querySelector("[data-discard]").onclick = () => resolve(false);
  dialog.querySelector(".confirm").onclick = () => resolve(true);
}
function switchScriptTab(next) {
  if (next === tab) return;
  guardChanges(() => {
    tab = next;
    sessionStorage.setItem("nrb.tab", tab);
    render();
  });
}
main.addEventListener("input", ({ target }) => {
  if (target.id === "nick") pendingNick = target.value;
  if (target.id === "user") pendingUser = target.value;
  if (target.dataset.field) {
    const key = target.dataset.field;
    if (target.value) drafts[key] = target.value;
    else delete drafts[key];
  }
  updateBar();
});
function finishEdit(commit) {
  if (page === 2 || page === 3) {
    if (commit) {
      const price = $("#minimum-price");
      if (price && !price.reportValidity()) return;
      if (price && !price.valueAsNumber) delete drafts[price.dataset.field];
      if (pendingUser && !addUser()) return;
      Object.assign(savedScripts, scriptState());
      initialScripts = JSON.stringify(savedScripts);
      sessionStorage.setItem("nrb.scripts", initialScripts);
    } else {
      restoreScripts();
      for (const key in drafts) delete drafts[key];
      Object.assign(drafts, savedScripts.fields);
    }
  } else if (page === 4) {
    if (commit) sessionStorage.setItem("nrb.query", query);
    else query = sessionStorage.getItem("nrb.query") || "";
  } else if (page === 5) {
    if (commit) {
      if (!/^\w{1,20}$/.test(pendingNick))
        return toast("Use letters, numbers or underscores", true);
      profile.Nickname = pendingNick;
      localStorage.nova = JSON.stringify(profile);
    } else pendingNick = profile.Nickname;
  }
  render();
  if (commit) toast("Changes saved");
}

function field(s, p) {
  return `<label>${s}<input data-field="${s}" type="url" autocomplete="off" placeholder="${p}"></label>`;
}
function toggle(s, key, on) {
  return `<div class="between item">${s}<input aria-label="${s}" type="checkbox" ${on ? "checked" : ""} onchange="${key}=this.checked;save()"></div>`;
}
function scripts() {
  const tabs = `<article class="tabs">${["Send items", "Visual"].map((s) => `<button class="${s === tab ? "active" : ""}" onclick="switchScriptTab('${s}')">${s}</button>`).join("")}</article>`;
  if (tab === "Visual") return tabs + visualScripts();
  return (
    tabs +
    `<div class="between"><h3>Game</h3>${gameFilter(false)}</div>
<article><h3>Usernames · ${users.length}/10</h3>${users.map((u, i) => `<div class="between item"><div class="row">${avatar(i)}${u}</div>${button("X", "users.splice(" + i + ",1);render()")}</div>`).join("")}<div class="row"><input id="user" maxlength="20" placeholder="Roblox username" onkeydown="if(event.key==='Enter')addUser()">${button("Plus", "addUser()", "Add")}</div></article>
<article>
  <h3>Filters</h3>
  <label>Minimum price
    <input id="minimum-price" data-field="minimumPrice" type="number" inputmode="decimal" min="0" step="any" value="0" aria-describedby="price-help">
  </label>
  <small id="price-help">Set to 0 to disable this filter.</small>
</article>
<article><h3>Discord notifications</h3>${toggle("Webhook Splitting", "split", split)}${(split ? ["Big Hits Webhook", "Small Hits Webhook", "Logs Webhook"] : ["Webhook"]).map((s) => field(s, "https://discord.com/api/webhooks/…")).join("")}</article>
${code("Script", "MM2 × Preview only")}
<article><div class="between"><h3>Visual Script</h3>${select(["None", "MM2 Halloween Farm", "Custom"], ["None", "MM2 Halloween Farm", "Custom"].indexOf(extra), "extra=this.value;render()")}</div>${extra === "Custom" ? field("Raw script link", "https://example.com/demo.lua") : ""}</article>`
  );
}
function tokenPreview() {
  const snippet = document.createElement("code");
  snippet.textContent = token;
  return secretCard("Demo access token", snippet);
}
function changePassword() {
  const hasPassword = demoSession.hasPassword;
  modal(`<h2>${hasPassword ? "Change password" : "Set password"}</h2>
    <p>Use a unique password just for this local demo.</p>
    <form>
      ${hasPassword ? '<label>Current password<input type="password" id="current-password" autocomplete="current-password" required></label>' : ""}
      <label>New password<input type="password" id="new-password" autocomplete="new-password" minlength="8" placeholder="At least 8 characters" required></label>
      <label>Confirm password<input type="password" id="confirm-password" autocomplete="new-password" minlength="8" required></label>
      <p role="alert"></p>
      <div class="right"><button type="button" onclick="dialog.close()">Cancel</button><button class="confirm">Save</button></div>
    </form>`);
  const form = dialog.querySelector("form");
  const error = form.querySelector("[role=alert]");
  dialog.addEventListener("close", () => form.reset(), { once: true });
  form.onsubmit = async (e) => {
    e.preventDefault();
    form.inert = true;
    error.textContent = "";
    try {
      const problem = await demoSession.setPassword(
        $("#new-password").value,
        $("#confirm-password").value,
        $("#current-password")?.value,
      );
      if (problem) {
        error.textContent = problem;
        return;
      }
      dialog.close();
      render();
      toast("Password saved");
    } catch {
      error.textContent = "Could not save your password. Please try again.";
    } finally {
      form.inert = false;
    }
  };
}
function toggleDiscordDemo() {
  const key = "nrb.discordDemo";
  if (localStorage.getItem(key)) {
    localStorage.removeItem(key);
    render();
    toast("Discord demo unlinked");
    return;
  }
  confirmAction(
    "Link Discord demo",
    "Anyone using this browser will be able to open your demo profile without a password. No Discord account will be connected.",
    () => {
      localStorage.setItem(key, "linked");
      render();
      toast("Discord demo linked");
    },
  );
}
function settings() {
  return `<article><h3>Profile</h3><div class="row"><input aria-label="Nickname" id="nick" maxlength="20" onkeydown="if(event.key==='Enter')finishEdit(true)"></div><div class="between item"><span class="row"><img src="assets/discord.svg" width="20" height="20" alt="">Discord <small>Demo</small></span><button onclick="toggleDiscordDemo()">${localStorage.getItem("nrb.discordDemo") ? "Unlink" : "Link"}</button></div>${toggle("Streamer mode", "profile.stream", profile.stream)}${toggle("Hide in leaderboard", "profile.hide", profile.hide)}</article>
<article><h3>Access</h3><div class="between item">Password<button onclick="changePassword()">${demoSession.hasPassword ? "Change password" : "Set password"}</button></div><div class="between item">Access token<button onclick="regenerate('token')">${localStorage.getItem("nrb.tokenHash") ? "Regenerate" : "Create"}</button></div><div class="between item">AutoJoiner script<button onclick="regenerate('script')">Regenerate</button></div></article>${token ? tokenPreview() : ""}<article class="actions">${["Log out", "Log out of all devices", "Delete account"].map((s, i) => `<button onclick="endSession(${i})">${s}</button>`).join("")}</article>`;
}
function endSession(i) {
  confirmAction(
    ["Log out", "Log out of all devices", "Delete account"][i],
    i === 2
      ? "This will delete your local demo preferences."
      : "Only this demo session will end.",
    () => {
      if (i === 2) {
        localStorage.removeItem("nova");
        for (const key of [
          "nrb.scripts",
          "nrb.offline",
          "nrb.endedSessions",
          "nrb.query",
          "nrb.tab",
          "nrb.section",
        ])
          sessionStorage.removeItem(key);
      }
      demoSession.end(i);
      location.replace(root.href);
    },
  );
}
function adminPosts() {
  return JSON.parse(localStorage.getItem("nrb.adminDemo") || "{}").posts || [];
}
function latestAnnouncement() {
  return adminPosts()[0]?.id || "interactive-charts";
}
window.addEventListener("storage", (event) => {
  if (event.key !== "nrb.adminDemo") return;
  latestUpdate = latestAnnouncement();
  $(".bell")?.classList.toggle(
    "unread",
    localStorage.getItem("nova.lastUpdate") !== latestUpdate,
  );
});
function notify() {
  modal(`<h2>Announcements</h2><div class="source">NRB team · Demo</div>
 <section class="update"><span class="tile">${icon("TrendingUp")}</span><div><h4>New interactive charts</h4><p>Choose a time range for each chart. Tap a point to see its date and value.</p></div></section>
 <section class="update"><span class="tile">${icon("Moon")}</span><div><h4>New light theme</h4><p>Switch between the graphite and light palettes using the sun or moon in the header.</p></div></section>`);
  const source = dialog.querySelector(".source");
  for (const post of adminPosts().reverse()) {
    const item = document.createElement("section");
    item.className = "update";
    item.innerHTML = `<span class="tile">${icon("Bell")}</span><div><h4></h4><p></p></div>`;
    item.style.overflowWrap = "anywhere";
    item.querySelector("h4").textContent = post.title;
    item.querySelector("p").textContent = post.body;
    source.after(item);
  }
  dialog.classList.add("updates");
  localStorage.setItem("nova.lastUpdate", latestUpdate);
  $(".bell").classList.remove("unread");
}
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let lastScreen = "";
function animateScreen() {
  const screen = page + ":" + tab;
  const entering = screen !== lastScreen;
  lastScreen = screen;
  if (reducedMotion.matches || !main.animate) return;

  const entrance = (selector, frames, duration, stagger = 0) => {
    document.querySelectorAll(selector).forEach((el, index) => {
      el.animate(frames, {
        duration,
        delay: Math.min(index * stagger, 220),
        easing: "cubic-bezier(.22,.85,.25,1)",
        fill: "backwards",
      });
    });
  };
  if (entering) {
    entrance(
      "main article, .heading, .banner",
      [
        { opacity: 0, transform: "translateY(14px)" },
        { opacity: 1, transform: "none" },
      ],
      430,
      42,
    );
    entrance(
      ".tabs .active",
      [
        { transform: "scale(.88)" },
        { transform: "scale(1.05)" },
        { transform: "none" },
      ],
      360,
    );
    entrance(
      ".item:nth-child(-n+10)",
      [
        { opacity: 0, transform: "translateX(-10px)" },
        { opacity: 1, transform: "none" },
      ],
      310,
      32,
    );
  }
  entrance(
    ".spark",
    [
      { clipPath: "inset(-15% 101% -15% -5%)" },
      { clipPath: "inset(-15% -5%)" },
    ],
    850,
    35,
  );
}

const systemLight = matchMedia("(prefers-color-scheme: light)");
const themeModes = [
  ["light", "Sun", "Light"],
  ["dark", "Moon", "Dark"],
  ["system", "Monitor", "As system"],
];
profile.theme ??= profile.light ? "light" : "dark";
function isLight() {
  return profile.theme === "system"
    ? systemLight.matches
    : profile.theme === "light";
}
systemLight.addEventListener("change", () => {
  if (profile.theme === "system") render();
});
function toggleTheme() {
  const update = () => {
    profile.theme = isLight() ? "dark" : "light";
    save();
  };
  if (document.startViewTransition && !reducedMotion.matches)
    document.startViewTransition(update);
  else update();
}

main.insertAdjacentHTML(
  "afterend",
  `
  <footer>
    <img src="assets/nrb-light.svg" alt="NRB" width="56" height="27">
    <nav aria-label="Social links">
      <a href="https://telegram.org/" target="_blank" rel="noopener noreferrer">
        <img src="assets/telegram.svg" alt="" width="20" height="20">Telegram
      </a>
      <a href="https://discord.com/" target="_blank" rel="noopener noreferrer">
        <img src="assets/discord.svg" alt="" width="20" height="20">Discord
      </a>
    </nav>
  </footer>`,
);

const accountPanel = document.createElement("section");
accountPanel.id = "account-panel";
accountPanel.popover = "auto";
accountPanel.setAttribute("aria-label", "Profile menu");
accountPanel.innerHTML = `
  <div class="account-id">${avatar(0)}<div><b></b><span></span></div></div>
  <div class="theme-options" role="group" aria-label="Theme">
    ${themeModes.map(([mode, symbol, label]) => `<button data-theme="${mode}">${icon(symbol)}${label}</button>`).join("")}
  </div>
  ${button("UserRoundPen", "profileAction('edit')", "Edit Profile")}
  <button onclick="profileAction('password')">${icon("KeyRound")}<span id="password-action"></span></button>
  <label>${icon("Radio")}Streamer Mode<input type="checkbox" data-pref="stream"></label>
  <label title="Hide in leaderboard">${icon("Trophy")}Hide rank<input type="checkbox" data-pref="hide"></label>
  ${button("Settings", "profileAction('settings')", "Settings")}
  ${button("PanelLeft", "profileAction('admin')", "Admin demo")}
  <hr>
  ${button("LogOut", "profileAction('logout')", "Log Out", "account-logout")}`;
$("header").after(accountPanel);
accountPanel.querySelectorAll("[data-theme]").forEach((btn) => {
  btn.onclick = () => {
    profile.theme = btn.dataset.theme;
    save();
  };
});
accountPanel.onchange = ({ target }) => {
  profile[target.dataset.pref] = target.checked;
  save();
};
function syncAccountPanel() {
  $("#password-action").textContent = demoSession.hasPassword
    ? "Change password"
    : "Set password";
  accountPanel.querySelector(".account-id b").textContent = profile.stream
    ? "Streamer"
    : profile.Nickname;
  accountPanel.querySelector(".account-id div span").textContent =
    profile.stream ? "Hidden" : "@" + profile.Nickname;
  accountPanel.querySelectorAll("[data-theme]").forEach((btn) => {
    btn.setAttribute("aria-pressed", btn.dataset.theme === profile.theme);
  });
  accountPanel.querySelectorAll("[data-pref]").forEach((input) => {
    input.checked = !!profile[input.dataset.pref];
  });
}
function profileAction(action) {
  accountPanel.hidePopover();
  const open = () => {
    if (action === "password") return changePassword();
    if (action === "admin") return location.assign(new URL("admin/", root));
    if (action === "logout") return endSession(0);
    go(5);
    if (action === "edit") {
      $("#nick").focus();
      $("#nick").select();
    }
  };
  if (page === 5 && action !== "logout" && action !== "admin") open();
  else guardChanges(open);
}

function render() {
  syncAccountPanel();
  document.body.classList.toggle("light", isLight());
  document.body.dataset.section = routes[page];
  const sidebar = $("aside");
  const logo = isLight() ? "assets/nrb-light.svg" : "assets/nrb.svg";
  if (!sidebar.childElementCount)
    sidebar.innerHTML =
      `<div class="brand"><img src="assets/nrb-light.svg" alt="NRB"><span><i aria-hidden="true">×</i> Dashboard</span></div>` +
      pages
        .map(
          (p, i) =>
            `<button onclick="go(${i})" title="${p}">${icon(icons[i])}<span>${p}</span></button>`,
        )
        .join("");
  const favicon = $('link[rel="icon"]');
  if (favicon.getAttribute("href") !== logo) favicon.setAttribute("href", logo);
  sidebar.querySelectorAll("button").forEach((item, i) => {
    item.classList.toggle("active", i === page);
    if (i === page) item.setAttribute("aria-current", "page");
    else item.removeAttribute("aria-current");
  });
  $("header").innerHTML =
    `<div class="row">${button("Menu", "toggleMenu()", "", "menu")}${pages[page]}<span class="live">Live</span></div><div class="row">${button(isLight() ? "Moon" : "Sun", "toggleTheme()")}<button class="bell ${localStorage.getItem("nova.lastUpdate") === latestUpdate ? "" : "unread"}" aria-label="Announcements" title="Announcements" aria-haspopup="dialog" onclick="notify()">${icon("Bell")}</button><button popovertarget="account-panel" aria-label="Profile">${avatar(0)}<span>${profile.stream ? "Streamer" : profile.Nickname}</span>${icon("ChevronDown")}</button></div>`;
  const oldGraphs = main.querySelectorAll(".graph");
  main.innerHTML =
    '<div class="progress"></div>' +
    (page < 2
      ? home(page === 1)
      : banner() + [, , scripts, join, historyPage, settings][page]());
  if (page === 4) $("#query").value = query;
  if ($("#nick")) $("#nick").value = pendingNick;
  if ($("#user")) $("#user").value = pendingUser;
  updateBar();
  document
    .querySelectorAll("[data-field]")
    .forEach((x) => (x.value = drafts[x.dataset.field] ?? x.defaultValue));
  main.querySelectorAll(".secret:not(.open)").forEach(addSparkles);
  animateBanner();
  animateScreen();
  main
    .querySelectorAll(".graph")
    .forEach((graph, i) => animateChart(graph, oldGraphs[i]));
}
function homeWave(ctx, t) {
  for (let j = 0; j < 52; j++) {
    ctx.beginPath();
    for (let x = 0; x <= 1800; x += 8) {
      let y =
        175 +
        Math.sin(x / 170 + j * 0.034 + t / 3800) * 77 +
        Math.cos(x / 99 + j * 0.047 - t / 2900) * 28 +
        (j - 26) * 3;
      ctx.lineTo(x, y);
    }
    ctx.strokeStyle =
      j % 8 === 0 ? "rgba(172,172,172,.6)" : "rgba(128,128,128,.42)";
    ctx.lineWidth = j % 8 === 0 ? 2 : 1;
    ctx.stroke();
  }
  for (let j = 1; j < 330; j++) {
    ctx.fillStyle =
      "rgba(230,230,230," + (0.55 + 0.45 * Math.sin(j + t / 500)) + ")";
    ctx.fillRect((j * 643) % 1800, (j * j * 197) % 300, j % 4, j % 4);
  }
}
function sectionScene(ctx, width, time, accent) {
  const t = time / 1000,
    tau = Math.PI * 2;
  ctx.fillStyle = ctx.strokeStyle = accent;
  ctx.lineWidth = 1.6;
  const dot = (x, y, r, a) => {
    ctx.globalAlpha = a;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, tau);
    ctx.fill();
  };
  const line = (x, y, u, v, a) => {
    ctx.globalAlpha = a;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(u, v);
    ctx.stroke();
  };
  const cx = width * 0.74;
  switch (routes[page]) {
    case "global-statistics": {
      // Rotating latitude and longitude samples, projected with an axial tilt.
      ctx.translate(cx, 177);
      ctx.rotate(-0.32);
      for (let j = -15; j <= 15; j++) {
        const lat = j * 0.1,
          r = 194 * Math.cos(lat);
        const count = Math.round(r * 0.52);
        for (let i = 0; i < count; i++) {
          const angle = t * 0.19 + (tau * i) / count;
          const z = Math.cos(angle);
          dot(
            r * Math.sin(angle),
            194 * Math.sin(lat),
            2 + 0.65 * z,
            0.32 + 0.25 * z,
          );
        }
      }
      break;
    }
    case "scripts": {
      // Token lines scroll at a constant speed and loop outside the frame.
      ctx.translate(width * 0.46, 0);
      ctx.transform(1, -0.09, -0.18, 1, 0, 0);
      const rows = Math.ceil((400 + width * 0.06) / 25);
      for (let i = 0; i < rows; i++) {
        const y =
          ((i * 25 - ((t * 18) % (rows * 25)) + rows * 25) % (rows * 25)) - 32;
        let x = 25 * (i % 4);
        for (let k = 0; k < 8; k++) {
          const length = 20 + ((i * 37 + k * 53) % 103);
          ctx.globalAlpha = 0.12 + 0.09 * ((i + k) % 4);
          ctx.beginPath();
          ctx.roundRect(x, y, length, 8, 4);
          ctx.fill();
          x += length + 12;
        }
        if (i % 3 === 0) dot(x, y + 4, 4, 0.65 + 0.34 * Math.sin(4 * t));
      }
      break;
    }
    case "autojoiner": {
      const nodes = Array.from({ length: Math.ceil(width / 30) }, (_, i) => [
        ((i * 0.618) % 1) * width + 36 * Math.sin(i + t * 0.42),
        150 + 134 * Math.sin(i * 12.23 + t * 0.28),
      ]);
      nodes.forEach(([x, y], i) => {
        for (let j = 0; j < i; j++) {
          const [u, v] = nodes[j],
            d = Math.hypot(u - x, v - y);
          if (d < 192) line(x, y, u, v, 0.46 * (1 - d / 192));
        }
        dot(x, y, 10, 0.08);
        dot(x, y, 3.8, 0.65 + 0.3 * Math.sin(i + t));
      });
      break;
    }
    case "history": {
      const spacing = 36,
        offset = t * 34;
      line(0, 200, width, 200, 0.42);
      for (
        let i = Math.floor(offset / spacing);
        i * spacing - offset < width + spacing;
        i++
      ) {
        const x = i * spacing - offset;
        const major = i % 4 === 0;
        line(x, 200, x, major ? 233 : 213, 0.43);
        if (!major) continue;
        const y = 44 + 90 * (0.5 + 0.5 * Math.sin(i * 4));
        line(x, y, x, 200, 0.44);
        dot(x, y, 6, 0.86);
        dot(x, y, 14 + 4 * Math.sin(i + t * 2), 0.12);
        dot(x, 200, 4, 0.75);
      }
      break;
    }
    case "settings": {
      ctx.translate(cx, 150);
      for (let i = 1; i <= 9; i++) {
        const r = 28 * i,
          phase = (t * (i % 2 ? 1 : -1) * 0.65) / i + i * 2;
        ctx.globalAlpha = 0.42;
        ctx.lineWidth = i % 3 === 0 ? 6 : 2;
        ctx.setLineDash(i % 3 === 0 ? [2, 8] : []);
        ctx.beginPath();
        ctx.arc(0, 0, r, phase, phase + tau * 0.84);
        ctx.stroke();
        dot(r * Math.cos(phase), r * Math.sin(phase), 4, 0.87);
      }
    }
  }
}
let bannerGeneration = 0;
function animateBanner() {
  const generation = ++bannerGeneration;
  const canvas = $("canvas"),
    ctx = canvas.getContext("2d");
  const accent = getComputedStyle(canvas).getPropertyValue("--accent").trim();
  canvas.width = 1800;
  canvas.height = 300;
  function draw(t) {
    if (!canvas.isConnected || generation !== bannerGeneration) return;
    const width =
      page === 0
        ? 1800
        : Math.round((300 * canvas.clientWidth) / (canvas.clientHeight || 1));
    if (canvas.width !== width) canvas.width = width;
    ctx.clearRect(0, 0, width, 300);
    ctx.save();
    if (page === 0) homeWave(ctx, t);
    else sectionScene(ctx, width, t, accent);
    ctx.restore();
    if (!reducedMotion.matches)
      setTimeout(() => requestAnimationFrame(draw), 50);
  }
  draw(performance.now());
}
reducedMotion.addEventListener("change", () => {
  if (reducedMotion.matches) {
    document
      .getAnimations()
      .filter((a) => a.constructor === Animation)
      .forEach((a) => a.cancel());
  } else if ($("canvas")) animateBanner();
});
if (
  location.pathname === root.pathname ||
  location.pathname === root.pathname + "index.html"
) {
  const last = sessionStorage.getItem("nrb.section");
  if (routes.includes(last)) page = routes.indexOf(last);
  history.replaceState(
    null,
    "",
    root.pathname + routes[page] + "/" + location.search + location.hash,
  );
}
// Restore sessions that were last viewing Receive Items.
if (sessionStorage.getItem("nrb.tab") === "1") {
  sessionStorage.removeItem("nrb.tab");
  if (page === 2) {
    page = routes.indexOf("autojoiner");
    history.replaceState(
      null,
      "",
      root.pathname + routes[page] + "/" + location.search + location.hash,
    );
  }
}
history.replaceState({ nrbIndex: historyIndex }, "");
// A popstate event arrives after the URL changes. Restore the edited entry
// before asking, so closing the dialog preserves both the URL and the forward history.
let pendingTraversal = 0;
window.addEventListener("popstate", (event) => {
  const next = event.state?.nrbIndex ?? 0;
  if (pendingTraversal && next === historyIndex) {
    const delta = pendingTraversal;
    pendingTraversal = 0;
    guardChanges(() => history.go(delta));
    return;
  }
  if (!edits.hidden && next !== historyIndex) {
    pendingTraversal = next - historyIndex;
    history.go(-pendingTraversal);
    return;
  }
  historyIndex = next;
  go(currentPage(), true);
});
go(page, true);
document.addEventListener("visibilitychange", updateGreeting);
setInterval(() => {
  updateGreeting();
  addHit(Date.now());

  if (page < 2) {
    $("#metrics").innerHTML = stats(page === 1);
    if (page === 1) main.lastElementChild.outerHTML = leader();
    else {
      $("#recent").innerHTML = table(period(0).list.slice(0, 5));
      document.querySelectorAll(".graph").forEach((el, j) => {
        const template = document.createElement("template");
        template.innerHTML = chart(j + 1);
        const next = template.content.querySelector(".graph");
        const input = el.querySelector("input");
        const focused = input === document.activeElement;
        const slider = next.querySelector("input");
        if (input.max === slider.max) slider.value = input.value;
        el.replaceWith(next);
        inspectPoint(slider, null, false);
        animateChart(next, el);
        if (focused) slider.focus({ preventScroll: true });
      });
    }
  }
  if (page === 4) $("#results").innerHTML = historyList();
  if (page === 3) refreshReceivers();
}, 30000);

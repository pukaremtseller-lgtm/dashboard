const $ = (selector) => document.querySelector(selector);
const form = $("form");
const profile = JSON.parse(localStorage.nova || "{}");
const system = matchMedia("(prefers-color-scheme: light)");
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
function theme() {
  const light =
    profile.theme === "system"
      ? system.matches
      : profile.theme
        ? profile.theme === "light"
        : !!profile.light;
  document.body.classList.toggle("light", light);
  $(".theme").innerHTML =
    `<svg><use href="${form ? "../" : ""}assets/icons.svg#${light ? "Moon" : "Sun"}"/></svg>`;
}
$(".theme").onclick = () => {
  profile.theme = document.body.classList.contains("light") ? "dark" : "light";
  localStorage.nova = JSON.stringify({
    ...JSON.parse(localStorage.nova || "{}"),
    theme: profile.theme,
  });
  theme();
};
system.addEventListener("change", theme);
theme();

const canvas = $("canvas"),
  ctx = canvas.getContext("2d");
let last = -Infinity;
function draw(t) {
  if (t - last < 40) return;
  last = t;
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    scale = Math.min(devicePixelRatio, 2);
  if (
    canvas.width !== Math.round(w * scale) ||
    canvas.height !== Math.round(h * scale)
  ) {
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
  }
  ctx.clearRect(0, 0, w, h);
  const phase = t * 0.00037;
  const color = getComputedStyle(document.body).getPropertyValue("--purple");
  ctx.lineWidth = 0.85;
  for (let j = 0; j < 52; j++) {
    const f = j / 51;
    ctx.strokeStyle = `rgba(${color},${0.12 + 0.32 * f})`;
    ctx.beginPath();
    for (let x = 0; x <= w + 6; x += 6) {
      const u = x / w;
      const y =
        h *
        (0.5 +
          0.3 * Math.sin(u * 6 + phase * 0.6 + f * 1.12) +
          0.14 * Math.sin(u * 12 - phase + f * 1.8) +
          0.1 * (f - 0.5));
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}
let animation;
function frame(t) {
  draw(t);
  if (!reduce.matches) animation = requestAnimationFrame(frame);
}
function restart() {
  cancelAnimationFrame(animation);
  last = -Infinity;
  frame(performance.now());
}
new ResizeObserver(restart).observe(canvas);
reduce.addEventListener("change", restart);

function preview(days) {
  const values = Array.from({ length: days }, (_, i) => {
    const n = days - 1 - i;
    return (
      40 +
      Math.round(
        68 * Math.exp(-n / 14) +
          17 * Math.cos(n * 1.7) +
          15 * Math.sin(n * 2.7) +
          10 * Math.cos(n * 0.48),
      )
    );
  });
  const sum = values.reduce((a, b) => a + b, 0);
  const money = (n) =>
    n.toLocaleString("en-US", { style: "currency", currency: "USD" });
  const metrics = [
    money(sum * 1.73),
    sum.toLocaleString("en-US"),
    money(Math.max(...values) * 0.78),
  ];
  document
    .querySelectorAll("strong")
    .forEach((el, i) => (el.textContent = metrics[i]));
  document
    .querySelectorAll("[data-days]")
    .forEach((b) =>
      b.setAttribute("aria-pressed", Number(b.dataset.days) === days),
    );
  const points = values
    .map((v, i) => [(960 * i) / (days - 1), 152 - v])
    .join(" ");
  $(".plot polyline").setAttribute("points", points);
  $(".plot path").setAttribute("d", "M0 155 L" + points + " L960 155Z");
  $(".dates").innerHTML = [days - 1, Math.round(days / 2), 0]
    .map((offset) => {
      const d = new Date();
      d.setDate(d.getDate() - offset);
      return (
        "<span>" +
        d.toLocaleDateString("en-US", { month: "short", day: "numeric" }) +
        "</span>"
      );
    })
    .join("");
  if (!reduce.matches) {
    document.querySelectorAll(".metrics strong, .dates").forEach((el) => {
      el.getAnimations().forEach((animation) => animation.cancel());
      el.animate(
        [
          { filter: "blur(5px)", opacity: 0.2 },
          { filter: "blur(0)", opacity: 1 },
        ],
        { duration: 240, easing: "ease-out" },
      );
    });
    $(".plot").animate(
      [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0)" }],
      { duration: 480, easing: "ease-out" },
    );
  }
}
if (!form) {
  document
    .querySelectorAll("[data-days]")
    .forEach((btn) => (btn.onclick = () => preview(Number(btn.dataset.days))));
  preview(30);
} else {
  const nameInput = $("#nickname"),
    password = $("#password"),
    confirmation = $("#confirm-password"),
    access = $("#access-token"),
    alertBox = $("[role=alert]");
  let register, byToken, setup;
  const tokenFormat = /^demo-[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
  function tokenChanged() {
    $("#copy").disabled = !tokenFormat.test(access.value);
    $("#copy").textContent = "Copy";
    alertBox.textContent = "";
  }
  access.oninput = tokenChanged;
  $("#generate").onclick = () => {
    access.value = "demo-" + crypto.randomUUID();
    tokenChanged();
    access.select();
  };
  $("#copy").onclick = async () => {
    try {
      await navigator.clipboard.writeText(access.value);
      $("#copy").textContent = "Copied";
    } catch {
      access.select();
      alertBox.textContent = "Copy the selected token manually.";
    }
  };
  function showForm() {
    register = ["#register", "#register-token"].includes(location.hash);
    byToken = register
      ? location.hash === "#register-token"
      : demoSession.tokenOnly || location.hash === "#token";
    setup =
      !byToken &&
      !register &&
      demoSession.registered &&
      !demoSession.hasPassword;
    const needsProfile = !register && !byToken && !demoSession.registered;
    const duplicate = register && demoSession.registered;
    document.title = (register ? "Register" : "Sign in") + " — NRB";
    $("h1").textContent = setup
      ? "Set a password"
      : register
        ? "Create a profile"
        : "Welcome back";
    $("#info").textContent = duplicate
      ? "This browser already has a profile. Sign in to continue."
      : needsProfile
        ? "Sign in with your local NRB profile or register in this browser."
        : byToken
          ? register
            ? "Enter or generate a new NRB demo token. Save it before registering. Your username will be generated automatically."
            : "Use the NRB demo token for this browser’s local profile."
          : setup
            ? "Your local profile needs a password. Choose one just for this demo."
            : register
              ? "This profile is local to this browser. Use a unique password just for this demo."
              : "Enter your username and password for this local NRB profile.";
    $("form button span").textContent = duplicate
      ? "Go to sign in"
      : setup
        ? "Set password"
        : register
          ? "Register"
          : "Sign in";
    document.querySelectorAll(".switch a").forEach((a) => {
      if (a.hash === (register ? "#register" : "#login"))
        a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    const method = $(".method");
    method.hidden = duplicate || (!register && demoSession.tokenOnly);
    method.href = register
      ? byToken
        ? "#register"
        : "#register-token"
      : byToken
        ? "#login"
        : "#token";
    method.textContent = register
      ? byToken
        ? "Use username and password"
        : "Register with Access Token"
      : byToken
        ? "Use username and password"
        : "Sign in with Access Token";
    $("#token-tools").hidden = !register || !byToken || duplicate;
    access.type = register ? "text" : "password";
    tokenChanged();
    $("#standard").hidden =
      password.disabled =
      nameInput.disabled =
        byToken || duplicate;
    $("#confirm-fields").hidden = confirmation.disabled =
      password.disabled || !(register || setup);
    password.autocomplete =
      register || setup ? "new-password" : "current-password";
    $("#token-fields").hidden = access.disabled = !byToken || duplicate;
    nameInput.value = setup
      ? JSON.parse(localStorage.nova || "{}").Nickname || ""
      : "";
    nameInput.readOnly = setup;
    access.value =
      password.value =
      confirmation.value =
      alertBox.textContent =
        "";
  }
  window.addEventListener("hashchange", () => {
    showForm();
    if (reduce.matches) return;
    document.querySelectorAll(".panel > :not(.switch)").forEach((el, i) => {
      el.getAnimations().forEach((animation) => animation.cancel());
      el.animate(
        [
          { opacity: 0, filter: "blur(7px)", transform: "translateY(6px)" },
          { opacity: 1, filter: "blur(0px)", transform: "none" },
        ],
        { duration: 245, delay: i * 20, fill: "backwards", easing: "ease-out" },
      );
    });
  });
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) showForm();
  });
  showForm();
  form.onsubmit = async (e) => {
    e.preventDefault();
    if ($(".panel").inert) return;
    if (register && demoSession.registered) {
      location.hash = "login";
      return;
    }
    if (!register && !demoSession.registered) {
      alertBox.textContent =
        "No local profile found. Choose Register to create one.";
      return;
    }
    const panel = $(".panel");
    panel.inert = true;
    alertBox.textContent = "";
    try {
      if (byToken) {
        const value = access.value.trim();
        if (!tokenFormat.test(value)) {
          alertBox.textContent =
            "Enter an NRB demo token in the format demo-xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx.";
          return;
        }
        const creating = register;
        const hash = await demoSession.digest(value);
        if (creating) {
          if (!demoSession.registerToken(hash)) {
            alertBox.textContent = "A profile already exists. Sign in instead.";
            return;
          }
        } else if (hash !== localStorage.getItem("nrb.tokenHash")) {
          alertBox.textContent =
            "Invalid demo token. Use your latest access token.";
          return;
        }
      } else if (register || setup) {
        const nickname = register ? nameInput.value : null;
        const error = await demoSession.setPassword(
          password.value,
          confirmation.value,
        );
        if (error) {
          alertBox.textContent = error;
          return;
        }
        if (nickname)
          localStorage.nova = JSON.stringify({
            ...JSON.parse(localStorage.nova || "{}"),
            Nickname: nickname,
          });
      } else {
        const username = nameInput.value;
        const valid = await demoSession.verifyPassword(password.value);
        if (
          !valid ||
          username !== JSON.parse(localStorage.nova || "{}").Nickname
        ) {
          alertBox.textContent = "Incorrect username or password.";
          return;
        }
      }
      demoSession.start();
      form.reset();
    } catch {
      alertBox.textContent =
        "Unable to open the local profile. Check browser storage and try again.";
      return;
    } finally {
      panel.inert = false;
    }
    if (!reduce.matches) {
      const exit = $(".panel").animate(
        [
          { opacity: 1, filter: "blur(0px)", transform: "none" },
          { opacity: 0, filter: "blur(8px)", transform: "scale(.97)" },
        ],
        { duration: 200, easing: "ease-in", fill: "forwards" },
      );
      await exit.finished.catch(() => {});
    }
    location.replace("../home/");
  };
}

// Local demo only. A server must enforce access for real accounts.
const demoSession = {
  get registered() {
    return !!localStorage.getItem("nrb.registration");
  },
  get active() {
    return (
      this.registered &&
      sessionStorage.getItem("nrb.session") ===
        localStorage.getItem("nrb.registration")
    );
  },
  async digest(value) {
    const bytes = new TextEncoder().encode(value);
    const hash = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(hash), (x) =>
      x.toString(16).padStart(2, "0"),
    ).join("");
  },
  start() {
    sessionStorage.setItem(
      "nrb.session",
      localStorage.getItem("nrb.registration"),
    );
  },
  end(scope) {
    sessionStorage.removeItem("nrb.session");
    if (scope === 1)
      localStorage.setItem("nrb.registration", crypto.randomUUID());
    if (scope === 2) {
      localStorage.removeItem("nrb.registration");
      localStorage.removeItem("nrb.tokenHash");
    }
  },
};
if (document.currentScript.hasAttribute("data-dashboard")) {
  const requireSession = () => {
    if (demoSession.active) return true;
    location.replace(
      new URL(
        "auth/" + (demoSession.registered ? "" : "#register"),
        document.baseURI,
      ),
    );
    return false;
  };
  if (requireSession()) {
    window.addEventListener("pageshow", requireSession);
    window.addEventListener("storage", requireSession);
    const app = document.createElement("script");
    app.src = "app.js?v=access-1";
    document.body.append(app);
  }
}

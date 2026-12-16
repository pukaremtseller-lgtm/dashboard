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
  get hasPassword() {
    return !!localStorage.getItem("nrb.password");
  },
  get tokenOnly() {
    return (
      this.registered &&
      !this.hasPassword &&
      !!localStorage.getItem("nrb.tokenHash")
    );
  },
  registerToken(hash) {
    if (this.registered) return false;
    const profile = JSON.parse(localStorage.nova || "{}");
    profile.Nickname = "NRB_" + crypto.randomUUID().slice(0, 8);
    localStorage.nova = JSON.stringify(profile);
    localStorage.setItem("nrb.tokenHash", hash);
    localStorage.setItem("nrb.registration", crypto.randomUUID());
    return true;
  },
  async derive(password, salt) {
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(password),
      "PBKDF2",
      false,
      ["deriveBits"],
    );
    const bits = await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        hash: "SHA-256",
        salt: new Uint8Array(salt),
        iterations: 600000,
      },
      key,
      256,
    );
    return btoa(String.fromCharCode(...new Uint8Array(bits)));
  },
  async verifyPassword(password) {
    const record = localStorage.getItem("nrb.password");
    if (!record) return false;
    const { salt, hash } = JSON.parse(record);
    return (
      (await this.derive(password, salt)) === hash &&
      record === localStorage.getItem("nrb.password")
    );
  },
  async setPassword(password, confirm, previous = null) {
    if (password.length < 8 || !password.trim())
      return "Use at least 8 characters.";
    if (password !== confirm) return "Passwords do not match.";
    const registration = localStorage.getItem("nrb.registration");
    if (this.tokenOnly && !this.active)
      return "Sign in with your access token first.";
    if (this.hasPassword) {
      if (!this.active || !previous || !(await this.verifyPassword(previous)))
        return "Incorrect current password.";
      if (password === previous) return "Choose a different password.";
    }
    const salt = Array.from(crypto.getRandomValues(new Uint8Array(16)));
    const hash = await this.derive(password, salt);
    if (registration !== localStorage.getItem("nrb.registration"))
      return "Profile changed. Reload and try again.";
    localStorage.setItem("nrb.password", JSON.stringify({ salt, hash }));
    localStorage.setItem("nrb.registration", crypto.randomUUID());
    this.start();
    return "";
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
      localStorage.removeItem("nrb.password");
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
    app.src = "app.js?v=password-1";
    document.body.append(app);
  }
}

// Local demo only. A server must enforce access for real accounts.
const demoSession = {
  key(name) {
    return "nrb.account." + name.toLowerCase();
  },
  get username() {
    return sessionStorage.getItem("nrb.username") || "";
  },
  read(name = this.username) {
    return JSON.parse(localStorage.getItem(this.key(name)));
  },
  accounts() {
    return Object.keys(localStorage)
      .filter((key) => key.startsWith("nrb.account."))
      .map((key) => JSON.parse(localStorage.getItem(key)));
  },
  get registered() {
    return this.accounts().length > 0;
  },
  get active() {
    return (
      !!this.username &&
      this.read()?.id === sessionStorage.getItem("nrb.session")
    );
  },
  get hasPassword() {
    return !!this.read()?.password;
  },
  update(fields) {
    if (!this.active) throw new Error("Session expired");
    const account = { ...this.read(), ...fields };
    localStorage.setItem(this.key(account.username), JSON.stringify(account));
    if (fields.id) this.start(account);
  },
  needsSetup(account) {
    return !account.password && !account.tokenHash && !account.discord;
  },
  async register(username, password, confirm) {
    if (!/^\w{1,20}$/.test(username)) return "Invalid username.";
    const error = this.passwordError(password, confirm);
    if (error) return error;
    const record = await this.makePassword(password);
    const existing = this.read(username);
    if (existing && !this.needsSetup(existing))
      return "Username already taken. Sign in or choose another.";
    const account = {
      id: crypto.randomUUID(),
      username,
      password: record,
      profile: existing?.profile || {
        Nickname: username,
        theme: JSON.parse(localStorage.nova || "{}").theme,
      },
    };
    localStorage.setItem(this.key(username), JSON.stringify(account));
    this.start(account);
    return "";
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
  passwordError(password, confirm) {
    if (password.length < 8 || !password.trim())
      return "Use at least 8 characters.";
    return password === confirm ? "" : "Passwords do not match.";
  },
  async makePassword(password) {
    const salt = Array.from(crypto.getRandomValues(new Uint8Array(16)));
    return { salt, hash: await this.derive(password, salt) };
  },
  async verifyPassword(password, account) {
    if (!account?.password) return false;
    const { salt, hash } = account.password;
    return (
      (await this.derive(password, salt)) === hash &&
      this.read(account.username)?.id === account.id
    );
  },
  async setPassword(password, confirm, previous = null) {
    const error = this.passwordError(password, confirm);
    if (error) return error;
    const account = this.read();
    if (account.password) {
      if (!previous || !(await this.verifyPassword(previous, account)))
        return "Incorrect current password.";
      if (password === previous) return "Choose a different password.";
    }
    const record = await this.makePassword(password);
    if (!this.active || this.read().id !== account.id)
      return "Profile changed. Reload and try again.";
    this.update({ password: record, id: crypto.randomUUID() });
    return "";
  },
  async digest(value) {
    const bytes = new TextEncoder().encode(value);
    const hash = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(hash), (x) =>
      x.toString(16).padStart(2, "0"),
    ).join("");
  },
  clearDrafts() {
    for (const key of [
      "scripts",
      "offline",
      "endedSessions",
      "query",
      "tab",
      "section",
    ])
      sessionStorage.removeItem("nrb." + key);
  },
  start(account) {
    if (account.username !== this.username) this.clearDrafts();
    sessionStorage.setItem("nrb.username", account.username);
    sessionStorage.setItem("nrb.session", account.id);
  },
  end(scope) {
    if (this.active && scope === 1) this.update({ id: crypto.randomUUID() });
    if (this.active && scope === 2)
      localStorage.removeItem(this.key(this.username));
    this.clearDrafts();
    sessionStorage.removeItem("nrb.session");
    sessionStorage.removeItem("nrb.username");
  },
};

// Preserve the original single browser profile and its password hash.
function migrateProfile() {
  const id = localStorage.getItem("nrb.registration");
  if (!id) return;
  const profile = JSON.parse(localStorage.nova || "{}");
  const username = /^\w{1,20}$/.test(profile.Nickname || "")
    ? profile.Nickname
    : "nullstrix";
  const account = {
    username,
    id,
    profile,
    password: JSON.parse(localStorage.getItem("nrb.password")),
    tokenHash: localStorage.getItem("nrb.tokenHash"),
    discord: localStorage.getItem("nrb.discordDemo") === "linked",
  };
  if (!demoSession.read(username))
    localStorage.setItem(demoSession.key(username), JSON.stringify(account));
  if (sessionStorage.getItem("nrb.session") === id) demoSession.start(account);
  localStorage.nova = JSON.stringify({
    theme: profile.theme,
    light: profile.light,
  });
  for (const key of ["registration", "password", "tokenHash", "discordDemo"])
    localStorage.removeItem("nrb." + key);
}
migrateProfile();
if (document.currentScript.hasAttribute("data-dashboard")) {
  const adminPage = document.currentScript.hasAttribute("data-admin");
  const owner = demoSession.username;
  const requireSession = () => {
    if (owner !== demoSession.username && demoSession.active) {
      location.reload();
      return false;
    }
    if (demoSession.active) return true;
    location.replace(
      new URL(
        "auth/" +
          (adminPage ? "?next=admin" : "") +
          (demoSession.registered ? "" : "#register"),
        document.baseURI,
      ),
    );
    return false;
  };
  if (requireSession()) {
    window.addEventListener("pageshow", requireSession);
    window.addEventListener("storage", requireSession);
    const app = document.createElement("script");
    app.src = adminPage ? "admin/admin.js?v=accounts-1" : "app.js?v=accounts-1";
    document.body.append(app);
  }
}

(() => {
  "use strict";
  const safe = {
    get(k) {
      try {
        return localStorage.getItem(k) || "";
      } catch {
        return "";
      }
    },
    set(k, v) {
      try {
        localStorage.setItem(k, v);
      } catch {}
    },
  };
  const root = document.documentElement;
  const pl = root.lang === "pl";

  // Theme: automatic → dark → light, as in the app.
  const modes = ["auto", "dark", "light"];
  let mode = modes.includes(safe.get("salonTheme")) ? safe.get("salonTheme") : "auto";
  const button = document.getElementById("theme");
  const names = pl
    ? { auto: "automatyczny", dark: "ciemny", light: "jasny" }
    : { auto: "automatic", dark: "dark", light: "light" };
  function apply() {
    if (mode === "auto") delete root.dataset.theme;
    else root.dataset.theme = mode;
    if (button) {
      button.textContent = { auto: "◐", dark: "☾", light: "☀" }[mode] + " " + names[mode];
      button.setAttribute("aria-label", (pl ? "Motyw: " : "Theme: ") + names[mode]);
    }
  }
  button?.addEventListener("click", () => {
    mode = modes[(modes.indexOf(mode) + 1) % modes.length];
    safe.set("salonTheme", mode);
    apply();
  });
  apply();

  // Remember a language chosen by hand.
  document.querySelectorAll("a[data-lang]").forEach((a) =>
    a.addEventListener("click", () => safe.set("salonLang", a.dataset.lang)),
  );

  // The newest release, straight from GitHub. The page works without it.
  const out = document.querySelectorAll("[data-latest]");
  if (out.length)
    fetch("https://api.github.com/repos/salon-player/salon/releases/latest", {
      headers: { Accept: "application/vnd.github+json" },
    })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((release) => {
        const date = new Date(release.published_at).toLocaleDateString(pl ? "pl-PL" : "en-GB", {
          year: "numeric",
          month: "long",
          day: "numeric",
        });
        out.forEach((el) => {
          el.textContent = el.dataset.latest.replace("{v}", release.tag_name.replace(/^v/, "")).replace("{date}", date);
        });
      })
      .catch(() => {});
})();

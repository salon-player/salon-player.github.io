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

  // Download: offer the package for the visitor's system first, Windows when unsure.
  function system() {
    const ua = navigator.userAgent;
    const platform = (navigator.userAgentData?.platform || navigator.platform || "").toLowerCase();
    // iPads present themselves as Macs; Salon does not run there.
    if (/mac/.test(platform) || /Macintosh/.test(ua)) return navigator.maxTouchPoints > 1 ? "windows" : "mac-arm";
    if (/android/i.test(ua)) return "windows";
    if (/linux|x11|cros/.test(platform) || /Linux|X11|CrOS/.test(ua)) return "linux";
    return "windows";
  }
  // Browsers do not say which processor a Mac has; Apple Silicon is the default.
  async function macProcessor() {
    try {
      const values = await navigator.userAgentData?.getHighEntropyValues(["architecture"]);
      if (values?.architecture) return values.architecture === "x86" ? "mac-intel" : "mac-arm";
    } catch {}
    try {
      const gl = document.createElement("canvas").getContext("webgl");
      const info = gl?.getExtension("WEBGL_debug_renderer_info");
      const renderer = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
      if (/Intel|AMD|Radeon|NVIDIA/i.test(renderer)) return "mac-intel";
    } catch {}
    return "mac-arm";
  }
  document.querySelectorAll("[data-download]").forEach((box) => {
    const main = box.querySelector(".download-main");
    const label = box.querySelector("[data-download-for]");
    const more = box.querySelector("details");
    const links = [...box.querySelectorAll("[data-os]")];
    function choose(os) {
      const link = links.find((a) => a.dataset.os === os) || links[0];
      main.href = link.href;
      label.textContent = link.dataset.for;
      links.forEach((a) => {
        const badge = a.querySelector(".os-badge");
        if (badge) badge.hidden = a !== link;
        if (a === link) a.setAttribute("aria-current", "true");
        else a.removeAttribute("aria-current");
      });
    }
    const os = system();
    choose(os);
    if (os === "mac-arm") macProcessor().then(choose);
    // Close the menu on a click elsewhere or Escape.
    document.addEventListener("click", (e) => {
      if (more.open && !more.contains(e.target)) more.open = false;
    });
    more.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && more.open) {
        more.open = false;
        more.querySelector("summary").focus();
      }
    });
  });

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

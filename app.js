(function () {
  const $ = (id) => document.getElementById(id);
  const keys = Object.keys(window.COASTERS);
  const esc = (s) => s.replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let timers = [];

  // ---- theme ----
  const VARS = { background: "bg", backgroundTop: "bg2", glow: "glow", shine: "shine", tint: "tint",
                 vignette: "vigc", title: "ink", caption: "accent" };
  const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return `${n >> 16 & 255} ${n >> 8 & 255} ${n & 255}`; };
  // ---- colors sampled from the photo ----
  const hex = (r, g, b) => "#" + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("").toUpperCase();
  function toHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    if (!d) return [0, 0, l];
    const s = d / (1 - Math.abs(2 * l - 1));
    const h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h * 60, s, l];
  }
  function fromHsl(h, s, l) {
    const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
    const f = (n) => 255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)));
    return hex(f(0), f(8), f(4));
  }
  // Colors at the very top and bottom of the photo as it is shown, blended with the soft edge.
  // Used to tint the browser bars (Chrome on Android via theme-color, Safari on iPhone via the edge strips).
  function edgeColors(img, focus, t, colors) {
    try {
      const W = 36, H = Math.max(36, Math.round(36 * innerHeight / innerWidth));
      const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
      const cx = cv.getContext("2d", { willReadFrequently: true });
      const sc = Math.max(W / img.naturalWidth, H / img.naturalHeight), dw = img.naturalWidth * sc, dh = img.naturalHeight * sc;
      const [fx, fy] = (focus || "50% 50%").split(" ").map((v) => parseFloat(v) / 100);
      cx.drawImage(img, (W - dw) * fx, (H - dh) * fy, dw, dh);
      const avg = (y0) => { const d = cx.getImageData(0, y0, W, 2).data; let r = 0, g = 0, b = 0;
        for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; } const n = d.length / 4; return [r / n, g / n, b / n]; };
      const v = parseInt(colors.vignette.slice(1), 16), vc = [v >> 16 & 255, v >> 8 & 255, v & 255];
      const on = t.effects.vignette !== false, k = (t.vignetteStrength ?? 55) / 100;
      const mix = (c, a) => hex(...c.map((x, i) => x + (vc[i] - x) * (on ? Math.min(1, a) : 0)));
      return { top: mix(avg(0), k * 0.6), bottom: mix(avg(H - 2), k * 1.4) };
    } catch (e) { return null; }
  }
  function tintBars() {
    const img = $("photo"), t = window.THEME;
    if (!t || !img.naturalWidth || !document.body.classList.contains("revealed")) return;
    const e = edgeColors(img, img.style.objectPosition, t, effective(t)); if (!e) return;
    const root = document.documentElement;
    root.style.setProperty("--edge-top", e.top); root.style.setProperty("--edge-bottom", e.bottom);
    root.style.backgroundColor = e.bottom;
    document.querySelector('meta[name="theme-color"]').content = e.top;
  }

  function samplePalette(img) {
    try {
      const cv = document.createElement("canvas"); cv.width = cv.height = 48;
      const cx = cv.getContext("2d", { willReadFrequently: true });
      cx.drawImage(img, 0, 0, 48, 48);
      const px = cx.getImageData(0, 0, 48, 48).data, all = [], bins = Array.from({ length: 24 }, () => ({ w: 0, h: 0, s: 0, n: 0 }));
      for (let i = 0; i < px.length; i += 4) {
        const hsl = toHsl(px[i], px[i + 1], px[i + 2]); all.push(hsl);
        const [h, s, l] = hsl;
        if (s > 0.25 && l > 0.2 && l < 0.8) { const b = bins[Math.floor(h / 15) % 24], w = s * (1 - Math.abs(l - 0.5)); b.w += w; b.h += h * w; b.s += s * w; b.n++; }
      }
      const ranked = bins.filter((b) => b.w).sort((a, b) => b.w - a.w);
      const main = ranked[0] ? [ranked[0].h / ranked[0].w, ranked[0].s / ranked[0].w] : [25, 0.5];
      const far = ranked.find((b) => { const d = Math.abs(b.h / b.w - main[0]) % 360; return Math.min(d, 360 - d) > 40; });
      const second = far ? far.h / far.w : (main[0] + 180) % 360;
      const byL = [...all].sort((a, b) => a[2] - b[2]), n = Math.max(1, all.length / 10 | 0);
      const avgHue = (arr) => { let x = 0, y = 0; for (const [h, s] of arr) { x += Math.cos(h * Math.PI / 180) * s; y += Math.sin(h * Math.PI / 180) * s; } return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360; };
      const darkH = avgHue(byL.slice(0, n)), lightH = avgHue(byL.slice(-n));
      const S = Math.min(Math.max(main[1], 0.55), 0.9);
      return {
        background: fromHsl(darkH, 0.35, 0.09), backgroundTop: fromHsl(darkH, 0.35, 0.18),
        glow: fromHsl(main[0], S, 0.55), shine: fromHsl(lightH, 0.6, 0.9), tint: fromHsl(second, 0.6, 0.7),
        vignette: fromHsl(lightH, 0.35, 0.97), title: fromHsl(darkH, 0.35, 0.12), caption: fromHsl(main[0], S, 0.36),
      };
    } catch (e) { return null; }
  }
  // ---- fonts (Google Fonts) ----
  const FONTS = {
    "Fraunces": { q: "Fraunces:opsz,wght@9..144,600", css: "Fraunces,Georgia,serif", w: 600 },
    "Playfair Display": { q: "Playfair+Display:wght@600", css: "'Playfair Display',Georgia,serif", w: 600 },
    "DM Serif Display": { q: "DM+Serif+Display", css: "'DM Serif Display',Georgia,serif", w: 400 },
    "Cormorant": { q: "Cormorant+Garamond:wght@600", css: "'Cormorant Garamond',Georgia,serif", w: 600 },
    "Abril Fatface": { q: "Abril+Fatface", css: "'Abril Fatface',Georgia,serif", w: 400 },
    "Great Vibes": { q: "Great+Vibes", css: "'Great Vibes',cursive", w: 400 },
    "Dancing Script": { q: "Dancing+Script:wght@600", css: "'Dancing Script',cursive", w: 600 },
    "Caveat": { q: "Caveat:wght@600", css: "Caveat,cursive", w: 600 },
    "Pacifico": { q: "Pacifico", css: "Pacifico,cursive", w: 400 },
    "Bebas Neue": { q: "Bebas+Neue", css: "'Bebas Neue',Impact,sans-serif", w: 400 },
    "Montserrat": { q: "Montserrat:wght@700", css: "Montserrat,system-ui,sans-serif", w: 700 },
    "Josefin Sans": { q: "Josefin+Sans:wght@600", css: "'Josefin Sans',system-ui,sans-serif", w: 600 },
  };
  const loaded = new Set();
  function loadFont(name) {
    const f = FONTS[name]; if (!f || loaded.has(name)) return; loaded.add(name);
    const l = document.createElement("link"); l.rel = "stylesheet";
    l.href = `https://fonts.googleapis.com/css2?family=${f.q}&display=swap`; document.head.appendChild(l);
  }
  const effective = (t) => (t.autoColors && window.CoasterApp.photoColors ? { ...t.colors, ...window.CoasterApp.photoColors } : t.colors);

  function applyTheme(t) {
    const root = document.documentElement, colors = effective(t);
    for (const [k, v] of Object.entries(VARS)) if (colors[k]) root.style.setProperty("--" + v, rgb(colors[k]));
    const font = FONTS[t.font] || FONTS.Fraunces; loadFont(t.font in FONTS ? t.font : "Fraunces");
    root.style.setProperty("--font", font.css); root.style.setProperty("--fw", font.w);
    root.style.setProperty("--tsize", (t.titleSize ?? 100) / 100);
    root.style.setProperty("--vig", (t.vignetteStrength ?? 55) / 100);
    for (const [k, on] of Object.entries(t.effects)) root.classList.toggle("off-" + k, !on);
    document.querySelector('meta[name="theme-color"]').content = colors.background;
    tintBars();
  }
  window.CoasterApp = { applyTheme, effective, FONTS, loadFont, play: () => play(), onDone: null, onPalette: null, photoColors: null };
  if (window.THEME) applyTheme(window.THEME);

  function pickKey() {
    const q = new URLSearchParams(location.search).get("c") || location.hash.replace(/\D/g, "");
    return window.COASTERS[q] ? q : keys[Math.floor(Math.random() * keys.length)];
  }

  function play() {
    timers.forEach(clearTimeout); timers = [];
    document.body.className = "";
    document.documentElement.style.removeProperty("--edge-top"); document.documentElement.style.removeProperty("--edge-bottom");
    document.documentElement.style.backgroundColor = "";
    document.querySelector('meta[name="theme-color"]').content = effective(window.THEME || { colors: {} }).background || "#0B162A";
    void document.body.offsetWidth; // restart CSS animations
    document.body.classList.add("play");
    const at = (ms, fn) => timers.push(setTimeout(fn, reduce ? 0 : ms));
    at(120, () => (window.THEME?.effects.vibrate !== false) && navigator.vibrate && navigator.vibrate([12, 60, 18]));
    at(900, () => { document.body.classList.add("revealed"); tintBars(); });
    at(1500, () => document.body.classList.add("titled"));
    at(3000, () => { document.body.classList.add("done"); window.CoasterApp.onDone && window.CoasterApp.onDone(); });
  }

  let loadId = 0;
  function load() {
    const c = window.COASTERS[pickKey()];
    $("subtitle").textContent = c.subtitle || "";
    $("title").innerHTML = [...c.title].map((ch, i) =>
      `<span style="--i:${i}">${ch === " " ? "&nbsp;" : esc(ch)}</span>`).join("");
    const url = c.photos[Math.floor(Math.random() * c.photos.length)], focus = c.focus || "50% 50%";
    const img = $("photo"), token = ++loadId;
    document.body.className = "waiting";
    // Fully download and decode the photo (and the name font) before anything is shown,
    // so the reveal never shows a half-loaded image.
    const pre = new Image();
    pre.src = url;
    const ready = (pre.decode ? pre.decode() : new Promise((r, j) => { pre.onload = r; pre.onerror = j; }));
    const fontReady = Promise.race([
      document.fonts ? document.fonts.load(`600 1em ${getComputedStyle(document.documentElement).getPropertyValue("--font") || "serif"}`, c.title) : null,
      new Promise((r) => setTimeout(r, 2500)),
    ]).catch(() => {});
    Promise.all([ready, fontReady]).then(async () => {
      if (token !== loadId) return;
      $("soft").style.backgroundImage = `url(${tinyBlur(pre)})`;
      $("soft").style.backgroundPosition = focus;
      img.style.objectPosition = focus;
      img.src = url;
      try { await img.decode(); } catch (e) {}
      if (token !== loadId) return;
      window.CoasterApp.photoColors = samplePalette(pre);
      if (window.THEME) applyTheme(window.THEME);
      window.CoasterApp.onPalette && window.CoasterApp.onPalette();
      requestAnimationFrame(() => requestAnimationFrame(play));
    }).catch(() => { if (token === loadId) requestAnimationFrame(play); });
  }

  // A tiny, soft copy of the photo shown while the sharp one fades in. Cheap for phones to draw.
  function tinyBlur(im) {
    try {
      const w = 40, h = Math.round(40 * im.naturalHeight / im.naturalWidth);
      const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
      const cx = cv.getContext("2d"); cx.filter = "blur(1.5px) saturate(1.3) brightness(1.1)";
      cx.drawImage(im, -2, -2, w + 4, h + 4);
      return cv.toDataURL("image/jpeg", 0.7);
    } catch (e) { return ""; }
  }

  // Optional test buttons (turn on with PREVIEW_NAV = true in config.js)
  if (window.PREVIEW_NAV) {
    const nav = document.createElement("nav");
    nav.className = "preview";
    nav.innerHTML = keys.map((k) => `<a href="#${k}">Coaster ${k}</a>`).join("");
    nav.addEventListener("click", (e) => e.stopPropagation());
    document.body.appendChild(nav);
    const ed = document.createElement("script");
    ed.src = "editor.js";
    document.body.appendChild(ed);
  }
  addEventListener("hashchange", load);
  addEventListener("resize", tintBars);
  document.body.addEventListener("click", () => document.body.classList.contains("done") && play());
  load();
})();

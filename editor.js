// Design panel. Only loads when PREVIEW_NAV = true in config.js.
(function () {
  const app = window.CoasterApp;
  const KEY = "coaster-theme-v3";
  const base = JSON.parse(JSON.stringify(window.THEME));
  let t;
  try { t = JSON.parse(localStorage.getItem(KEY)) || base; } catch { t = base; }
  t = { font: t.font || base.font || "Fraunces", titleSize: t.titleSize ?? base.titleSize ?? 100, autoColors: t.autoColors ?? base.autoColors ?? false, colors: { ...base.colors, ...t.colors }, vignetteStrength: t.vignetteStrength ?? base.vignetteStrength ?? 55,
        effects: { ...base.effects, ...t.effects } };
  for (const k of Object.keys(t.colors)) if (!(k in base.colors)) delete t.colors[k];
  for (const k of Object.keys(t.effects)) if (!(k in base.effects)) delete t.effects[k];
  const history = [];

  const COLOR_LABELS = { background: "Background", backgroundTop: "Background, top", glow: "Glow and waves", shine: "Wave shine",
    tint: "Wave outer edge", vignette: "Photo edge", title: "Name", caption: "Caption" };
  const FX_LABELS = { glow: "Glow from the top", waves: "Ripple waves", wobble: "Photo wobble", drop: "Photo opens from top",
    blur: "Photo starts blurry", vignette: "Soft photo edge", letters: "Name writes in", vibrate: "Buzz (Android)" };
  const PRESETS = {
    "Bears": { background: "#0B162A", backgroundTop: "#16284A", glow: "#E8671E", shine: "#FFE2C4", tint: "#78AAFF", vignette: "#FFFFFF", title: "#0B162A", caption: "#C83803" },
    "Acacia": { background: "#2A170B", backgroundTop: "#4A2A14", glow: "#D98A3D", shine: "#FFE9C9", tint: "#FFD08A", vignette: "#FFF6EA", title: "#3A200E", caption: "#B5651D" },
    "Midnight": { background: "#05060F", backgroundTop: "#141A3A", glow: "#6E7BFF", shine: "#E4E8FF", tint: "#FF7BD5", vignette: "#05060F", title: "#FFFFFF", caption: "#9AA4FF" },
    "Champagne": { background: "#F4EEE6", backgroundTop: "#FFFFFF", glow: "#D4A25A", shine: "#FFFFFF", tint: "#F1C9A0", vignette: "#FFFFFF", title: "#2B2118", caption: "#A0702E" },
  };

  const esc = (s) => String(s).replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  const panel = document.createElement("section");
  panel.className = "ed";
  panel.setAttribute("aria-label", "Design panel");
  const btns = document.createElement("div");
  btns.className = "ed-btn";
  btns.innerHTML = `<button id="ed-replay">Replay</button><button id="ed-open" aria-expanded="false">Design</button>`;

  function render() {
    panel.innerHTML = `
      <div class="bar">
        <button class="main" id="ed-play">Replay</button>
        <label class="row" style="border:0;gap:.5rem"><input type="checkbox" id="ed-loop"> Loop</label>
        <button id="ed-undo">Undo</button>
        <button id="ed-reset">Reset</button>
        <button id="ed-close">Close</button>
      </div>
      <h2>Font</h2>
      <div class="fonts">${Object.entries(app.FONTS).map(([n, f]) =>
        `<button data-font="${esc(n)}" aria-pressed="${t.font === n}" style="font-family:${f.css};font-weight:${f.w}">${esc(n)}</button>`).join("")}</div>
      <label class="row">Name size<input type="range" min="60" max="160" id="ed-size" value="${t.titleSize}" style="width:140px;accent-color:#E8671E"></label>
      <h2>Colors</h2>
      <label class="row">Match colors to the photo<input type="checkbox" id="ed-auto" ${t.autoColors ? "checked" : ""}></label>
      <h2>Color presets</h2>
      <div class="bar presets">${Object.keys(PRESETS).map((p) => `<button data-preset="${esc(p)}">${esc(p)}</button>`).join("")}</div>
      <h2>Fine-tune colors</h2>
      <p class="note" style="margin:0 0 .3rem">${t.autoColors ? "Showing colors taken from the photo. Changing one switches off photo matching." : ""}</p>
      ${Object.entries(COLOR_LABELS).map(([k, l]) => `<label class="row">${l}<input type="color" data-color="${k}" value="${esc(app.effective(t)[k])}"></label>`).join("")}
      <label class="row">Photo edge strength<input type="range" min="0" max="100" id="ed-vig" value="${t.vignetteStrength}" style="width:140px;accent-color:#E8671E"></label>
      <h2>Effects</h2>
      ${Object.entries(FX_LABELS).map(([k, l]) => `<label class="row">${l}<input type="checkbox" data-fx="${k}" ${t.effects[k] ? "checked" : ""}></label>`).join("")}
      <h2>Done?</h2>
      <div class="bar"><button class="main" id="ed-copy">Copy settings</button></div>
      <p class="note" id="ed-msg">Copies your colors and switches. Paste them into the chat with Claude, or over the THEME block in config.js, to put them on the real site.</p>`;
    panel.querySelector("#ed-loop").checked = loop;
  }

  let loop = false;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(t)); } catch {} };
  const snapshot = () => { history.push(JSON.stringify(t)); if (history.length > 50) history.shift(); };
  const update = (replay) => { window.THEME = t; app.applyTheme(t); save(); if (replay) app.play(); };

  panel.addEventListener("click", (e) => {
    e.stopPropagation();
    const b = e.target.closest("button");
    if (!b) return;
    if (b.id === "ed-play") app.play();
    if (b.id === "ed-close") toggle(false);
    if (b.id === "ed-undo" && history.length) { t = JSON.parse(history.pop()); render(); update(true); }
    if (b.id === "ed-reset") { snapshot(); t = JSON.parse(JSON.stringify(base)); render(); update(true); }
    if (b.dataset.font) { snapshot(); t.font = b.dataset.font;
      panel.querySelectorAll("[data-font]").forEach((x) => x.setAttribute("aria-pressed", x === b)); update(true); }
    if (b.dataset.preset) { snapshot(); t.autoColors = false; t.colors = { ...PRESETS[b.dataset.preset] }; render(); update(true); }
    if (b.id === "ed-copy") {
      const text = "window.THEME = " + JSON.stringify(t, null, 2) + ";";
      const msg = panel.querySelector("#ed-msg");
      navigator.clipboard.writeText(text)
        .then(() => { msg.textContent = "Copied. Paste it into the chat with Claude and the live site will be updated."; })
        .catch(() => { msg.innerHTML = "Copy was blocked here. Select this text and copy it:<pre style='white-space:pre-wrap;font-size:12px'>" + esc(text) + "</pre>"; });
    }
  });
  panel.addEventListener("focusin", (e) => { if (e.target.dataset.color || e.target.id === "ed-vig" || e.target.id === "ed-size") snapshot(); });
  panel.addEventListener("input", (e) => {
    const el = e.target;
    if (el.dataset.color) {
      if (t.autoColors) { t.colors = { ...app.effective(t) }; t.autoColors = false; panel.querySelector("#ed-auto").checked = false; }
      t.colors[el.dataset.color] = el.value.toUpperCase(); update(false);
    }
    if (el.id === "ed-size") { t.titleSize = +el.value; update(false); }
    if (el.id === "ed-vig") { t.vignetteStrength = +el.value; update(false); }
  });
  panel.addEventListener("change", (e) => {
    const el = e.target;
    if (el.dataset.fx) { snapshot(); t.effects[el.dataset.fx] = el.checked; update(true); }
    if (el.dataset.color) app.play();
    if (el.id === "ed-auto") { snapshot(); t.autoColors = el.checked; render(); update(true); }
    if (el.id === "ed-loop") { loop = el.checked; if (loop) app.play(); }
  });

  function toggle(open) {
    panel.classList.toggle("open", open);
    document.documentElement.classList.toggle("ed-open", open);
    btns.querySelector("#ed-open").setAttribute("aria-expanded", open);
    btns.style.display = open ? "none" : "";
  }
  btns.addEventListener("click", (e) => {
    e.stopPropagation();
    if (e.target.id === "ed-open") toggle(true);
    if (e.target.id === "ed-replay") app.play();
  });
  app.onPalette = () => { if (t.autoColors && !panel.contains(document.activeElement)) render(); };
  app.onDone = () => { if (loop) setTimeout(() => loop && app.play(), 1200); };

  Object.keys(app.FONTS).forEach(app.loadFont); // so each button shows its own font
  render();
  document.documentElement.classList.add("editing");
  document.body.append(panel, btns);
  update(false);
  if (innerWidth > 760) toggle(true); // start open on computers
})();

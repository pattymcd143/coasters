// ===== The only file you need to edit =====
// Each coaster's NFC tag points to:  https://<your-site>/?c=1   (2, 3, 4 for the others)
// Put photos in the /photos folder and list them below.
// If a coaster has more than one photo, a random one shows on each tap.
// focus = which part of the photo stays in view when the screen crops it ("50% 30%" = center, upper third).

window.COASTERS = {
  1: { title: "Harry", subtitle: "", photos: ["photos/coaster1-1.jpg"], focus: "50% 30%" },
  2: { title: "Chase", subtitle: "", photos: ["photos/coaster2-1.jpg"], focus: "40% 25%" },
  3: { title: "Eileen", subtitle: "", photos: ["photos/coaster3-1.jpg"], focus: "55% 25%" },
  4: { title: "Charlie", subtitle: "", photos: ["photos/coaster4-1.jpg"], focus: "50% 35%" },
};


// Look and feel. Easiest way to change: open the preview, use the Design panel,
// press "Copy settings", and paste the result over this block.
window.THEME = {
  "font": "Pacifico",
  "titleSize": 126,
  "autoColors": true,
  "colors": {
    "background": "#0B162A",
    "backgroundTop": "#16284A",
    "glow": "#E8671E",
    "shine": "#FFE2C4",
    "tint": "#78AAFF",
    "vignette": "#FFFFFF",
    "title": "#0B162A",
    "caption": "#C83803"
  },
  "vignetteStrength": 55,
  "effects": {
    "glow": true,
    "waves": false,
    "wobble": true,
    "drop": true,
    "blur": true,
    "vignette": true,
    "letters": false,
    "vibrate": true
  }
};

window.PREVIEW_NAV = false; // true = show coaster buttons + Design panel (for testing)

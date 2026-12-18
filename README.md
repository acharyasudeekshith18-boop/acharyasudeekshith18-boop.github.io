# acharyasudeekshith18-boop.github.io

My portfolio — a single static page with a film-style intro.

**What it is**
- A five-part intro built in Three.js: comic panels that melt through golden light, a camera fly-in through the monitor, a corridor of pictures, my name cut through a brushed metal plate on red, then a walk-in that resolves into the site logo.
- The portfolio itself: about, four public projects, skills, contact.

**Built with**
- [Three.js](https://threejs.org/) — the 3D intro (geometry, camera flight, lights, materials)
- Plain HTML, CSS and JavaScript (ES modules) — no framework, no build step
- GitHub Pages — hosting

**Files**
- `index.html` — the page
- `site.css` — all styling
- `intro.js` — the Three.js intro film
- `app.js` — page behaviour (scroll reveals, progress bar, intro controls)
- `three.module.js`, `FontLoader.js`, `TextGeometry.js`, `helvetiker_bold.typeface.json` — Three.js and the font used for the 3D name
- `*.woff2` — Bebas Neue, Inter, Instrument Serif, Bangers
- `portrait*.jpg`, `portrait-cutout.png`, `comic-me.jpg`, `panel-*.jpg` — the photographs and the comic frames used in the intro

Press **R** on the page to replay the intro, or use the *Replay the intro* button in the footer.

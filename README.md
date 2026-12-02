# Tanmay Pawar — Portfolio

Static site (HTML/CSS/JS, no build step). Served by GitHub Pages.
GSAP + ScrollTrigger + Lenis are vendored in `assets/vendor/` (no CDN dependency); the hero background is a hand-written WebGL shader in `script.js`.

## Run locally
    python3 -m http.server 8000   # open http://localhost:8000

## Deploy to GitHub Pages
1. Create a repo named `Tanmay6461.github.io` (site lives at https://tanmay6461.github.io)
   — or any repo name (site lives at https://tanmay6461.github.io/<repo>).
2. Push:
       git init && git add . && git commit -m "Portfolio"
       git branch -M main
       git remote add origin https://github.com/Tanmay6461/Tanmay6461.github.io.git
       git push -u origin main
3. Repo → Settings → Pages → Source: "Deploy from a branch" → `main` / `(root)` → Save.

## Editing
- Content: `index.html` (sections are commented `<!-- ===== NAME ===== -->`)
- Colors: CSS variables at the top of `style.css`
- Terminal commands: `cmds` object in `script.js`
- Résumé: replace `assets/Tanmay_Pawar_Resume.pdf`

# _tools: how the teacher tool apps are built

Each teacher tool app (calcupix/, besharp/, ... ) is a Capacitor 8 project whose web files come from the website repo.

- `tools.json` lists every tool: its folder on the site, app name, and any app-only text replacements (share
  links that must point to ateyourhomework.com), CDN libraries to bundle, and extra site files it loads.
- `sync.mjs` copies the tool from the website repo into `<tool>/src/`, keeping site paths
  (`src/calcupix/...`, plus only the `/courses/assets/` and `/hub/assets/` files it uses).
- `build.mjs` (`npm run build` in a tool folder) makes `www/`: removes the website header and menu, adds the app
  layer, bundles fonts and libraries, applies the replacements, and fails loudly if any of them no longer match.
- `shim.js` is the app layer (only active inside the app): website links open in an in-app Safari window,
  downloads go to the share sheet, Print uses AirPrint, and `location.href='/page/'` calls go through `AYHApp.go`.
- `app.css` keeps content clear of the notch and home indicator.
- `ios-template/` and `new-tool.mjs` create a new tool app folder; `package.template.json` is its package.json.

## Update a tool after changing it on the website
```
cd calcupix
node ../_tools/sync.mjs ../../ateyourhomework/site   # or wherever the website repo's site/ folder is
npm run build                                        # check it builds
git add src && git commit -m "Calcupix: update from site"
```
Then run its Codemagic workflow. Codemagic runs `npm run build` itself, so committing `src/` is enough.

## Add another tool
Add an entry to `tools.json`, then from the repo root: `node _tools/new-tool.mjs <id>`, `cd <id>`, `npm install`,
sync, build, `npx capacitor-assets generate --ios` (after putting icon.png and splash.png in `<id>/assets/`),
`npx cap sync ios`, and copy a teacher tool workflow in `codemagic.yaml`.

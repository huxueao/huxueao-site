# Janus — Codex project handoff

## Start here

This is Hu Xueao's existing, deployed personal website. Continue this project; do not scaffold a replacement. Read `README.md` for implementation, commands, and deployment details. `NEXT_UPDATE.md` records completed changes as well as historical decisions; later decisions supersede earlier ones.

- Website: https://huxueao.com
- Repository: https://github.com/huxueao/huxueao-site
- Cloudflare Pages project: `huxueao-site`.
- Production branch: `main`. A push or merge to `main` triggers a live deployment; other branches create previews.
- Handoff prepared on 2026-12-08. Local `main` was fast-forwarded to `83b1e4a`, including eight market-data updates after the last website layout change. Check current Git state before editing; this is a dated snapshot.
- This handoff does not request a new redesign, feature, publication, or deployment. Continue with the user's next request.

## User preferences

- Respond in Chinese unless asked otherwise. Use simple, precise English in the website UI, with the existing English/Chinese toggle.
- The site is named **Janus**, not Oblique. Some database names and legacy storage keys retain `oblique` for compatibility; do not rename them merely to match the brand.
- Follow the Windows XP Luna design chosen on 2026-12-17. Use an Explorer-style window with subdued blue title bars, warm gray toolbars and a vivid meadow wallpaper. Keep the layout orderly, the labels simple and articles easy to read on white.
- Keep Writing and Projects as the two main sections. Leave Index out and keep owner sign-in inside the taskbar menu under **Start → Sign in** (**开始 → 后台登录**).
- The homepage introduction was deliberately removed: do not restore “Writing and small projects.” / “文章与小作品。” or “By Hu Xueao.” / “Hu Xueao 的个人网站。”.
- Use the spherical fishbowl logo in `public/assets/aero/janus-bowl.webp`. The blocky silver Janus coin has two opposing profiles, sits at an angle and spans about half the bowl's width. The wallpaper is `public/assets/aero/meadow.webp`. Use the custom SVG icons in `public/xp-icons.js`.
- Keep the floating rectangular assistant glossy white, including on hover and drag. Its expression changes, and it has no mouth or chat function. Keep its identity separate from the owner's.
- Desktop readability and game playability come first; games require landscape on touch devices.

## Implemented features

- Visitors can drag, maximize and minimize the Explorer window, filter posts or games, read individual articles, switch languages and move the floating assistant.
- `/admin`: Cloudflare Access owner login, drafts/publishing, tags, preview, recovery, and conflicting-edit protection.
- Tiptap/ProseMirror visual editor: bold/italic/underline, headings, font sizes, alignment, lists, tables, links, undo/redo, formatted paste, and inline images.
- Images can be pasted, dropped, or inserted at the cursor, with size, alignment, captions, and alt text. Larger still images are compressed in the browser.
- References have a separate editor field and a collapsible section below the public article. Legacy Markdown remains supported; visual edits use validated structured rich text.
- Strata (`/play/strata`): mining card game with private decks, a shared mine, tutorial, and a programmatic AI opponent.
- Candle Flight (`/play/candle-flight`): pixel Flappy Bird game using NVIDIA, Tesla, Apple, and Bitcoin daily candles for a rolling year. Open-to-close bodies are passage windows. Preserve real price proportions and vertical camera movement; controls are click/tap/Space to flap, not hold to rise. The desktop board is wide and collision forgiving.
- Both games run locally in the browser without model API calls or per-move AI charges. Candle Flight data updates through GitHub Actions; data freshness must be checked rather than assumed.
- A Word article was previously imported as a draft. That was completed work; do not repeat the import or publish it automatically. Check the current database state before changing any article.

## Code and content boundaries

- `public/`: public frontend, owner editor, `game/`, and `flight/`.
- `editor/toolkit.js`: bundled editor dependencies.
- `worker/`: Pages routing, API, and Access authentication.
- `migrations/`: D1 schema. `dev/`: loopback-only Node/SQLite development server.
- `scripts/`: build, data refresh, and browser checks. `tests/`: unit/API tests.
- Root `index.html` and `assets/` are legacy files. The deployment is generated from `public/` and `worker/` into `dist/`.
- Production articles and uploaded media live in **Cloudflare D1**, not GitHub. A Git clone does not copy those articles; the local development database is separate.
- `.local/` may contain credentials, local databases, unpublished document imports, and test artifacts. Do not commit it, dump its contents, or embed credentials in source or handoff documents.
- Keep the existing HTML/rich-text validation, CSP, Access JWT checks, origin checks, and fail-closed preview behavior. The development login must remain local only.
- Preserve drafts unless the user explicitly requests publication. Do not run mutation-based browser tests against production.

## Local development and checks

Use Node 22.13+; Node 24 is recommended. On the original Windows machine Node is at `D:\node\node.exe` and npm at `D:\node\npm.cmd` if they are missing from PATH.

```sh
npm ci
npm run dev
# http://127.0.0.1:4321
# Local owner login: http://127.0.0.1:4321/dev/login

npm run check
npm test
npm run build:pages
```

Use checks appropriate to the change. Browser suites require a running local server and Chrome; `TEST_BASE` changes the URL and `CHROME_PATH` selects Chrome. Available scripts include `test:browser`, `test:editor-browser`, `test:references-browser`, `test:rich-editor-browser`, and `test:flight-browser`. See `README.md` for scope. A documentation-only handoff does not require gameplay tests or a release.

## Deployment

- Existing Pages build: `npm run build:pages`; output `dist`; Node 24.
- Production D1: `oblique`; preview D1: `oblique-preview`. Preserve existing bindings in `wrangler.jsonc`. Do not recreate databases or replace production content with local data.
- Access team: `huxueao.cloudflareaccess.com`. Owner editor and admin API are protected, and the Worker independently validates authentication.
- `ACCESS_TEAM_DOMAIN`, `ACCESS_AUD`, and `OWNER_EMAIL` are existing Pages secrets. Do not print them or replace them with plaintext variables. A new Codex environment may require its own GitHub/Cloudflare authorization; GitHub source access alone is not deployment or database authorization.
- For schema changes, apply the appropriate migration to preview, verify, then apply to production before deploying code that needs it. Existing migrations through `0003_rich_text.sql` were applied during the completed editor release; inspect migration state instead of recreating schema.
- Read-only production checks are useful after an authorized release; browser mutation suites belong on loopback. Verify public pages and expected login protection, as applicable to the change.

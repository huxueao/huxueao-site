# Janus — huxueao.com

Janus is Hu Xueao's personal website for writing, projects and playable browser games. Its desktop takes inspiration from Windows XP Luna, with an Explorer-style window, muted blue title bars and warm gray toolbars against a vivid meadow. Articles use serif text on a white page. The site runs on the existing Cloudflare Pages project **`huxueao-site`**.

`public/aero.css` styles the desktop, `public/aero-admin.css` the owner editor and `public/aero-mascot.css` the floating assistant. The custom SVG icons live in `public/xp-icons.js`. The original AI-generated artwork in `public/assets/aero/` includes the `meadow.webp` wallpaper and the `janus-bowl.webp` logo. The tilted silver Janus coin spans about half the width of the spherical fishbowl.

## Features

- Drag the Explorer window by its title bar, maximize it or minimize it to the taskbar. Filter posts or games, browse Writing and Projects, or open individual posts. Old `/experiments`, `/index` and `/about` links redirect to their replacements.
- English/Chinese interface toggle, remembered in this browser. Article text stays in the language its author wrote it.
- The floating assistant is glossy white. It changes expression on hover and drag, and you can also move it with the arrow keys.
- Open **Start → Sign in** (**开始 → 后台登录**) on the taskbar to reach the owner editor at `/admin`. It supports visual rich text, tables, images, references, preview, drafts, publishing, tags, local recovery and conflict detection. Switching interface language preserves unsaved edits.
- **Strata** at `/play/strata`: three preset decks, private hands and decks, a shared 30-card mine, digging, crew combat, scoring, mulligan, and local saves.
- An interactive practice match teaches digging, playing crew, turn order, and combat without replacing a saved match. Card categories have names and colors; original pixel sprites and short particles accompany actions. Reduced-motion preferences are respected.
- Cloudflare D1 stores publication content. Signed Cloudflare Access JWTs protect the editor and its API. Production has no development login bypass.

## Local preview

Requires Node 22.13+ (Node 24 recommended).

```sh
npm ci
npm run dev
```

Open **http://127.0.0.1:4321**. The local owner login is **http://127.0.0.1:4321/dev/login**. It exists only in `dev/server.mjs`, binds to loopback, and checks Host and Origin. Local content is in `.local/oblique.sqlite`; its original name is retained to preserve content. `PORT` selects another local port.

## Existing Cloudflare deployment

The existing Pages project is `huxueao-site`, connected to GitHub and **huxueao.com**. A push to `main` triggers production deployment. Other branches create previews.

- Build command: `npm run build:pages`; output: `dist`; Node: 24.
- The build bundles `worker/index.js` as `dist/_worker.js`, copies `public/`, bundles the editor dependencies as `dist/editor-toolkit.js`, and routes requests through the Worker. Development credentials are never deployed.
- Production D1 is `oblique`; preview D1 is `oblique-preview`. Both databases and the initial schema already exist. Keep their names and bindings in `wrangler.jsonc`; do not recreate them. Future migrations: `npm run db:remote`, or `npx wrangler d1 migrations apply oblique-preview --remote --env preview` for preview.
- Owner login uses Cloudflare Access at `https://huxueao.cloudflareaccess.com`. Its self-hosted application protects `huxueao.com/admin*` and `huxueao.com/api/admin/*` with an Allow policy for the owner's email. The Worker independently verifies signature, issuer, audience, expiration, and owner email. Unprotected alternate hostnames cannot bypass this verification.

The following values must be stored as **Pages secrets (`secret_text`)**, not plaintext dashboard variables. Wrangler is the configuration source of truth and can remove plaintext variables absent from its configuration during deployment.

| Secret | Value |
| --- | --- |
| `ACCESS_TEAM_DOMAIN` | Full HTTPS URL, such as `https://huxueao.cloudflareaccess.com` |
| `ACCESS_AUD` | The Access application's audience tag |
| `OWNER_EMAIL` | The exact permitted email address |

Production owner login is configured. Preview has a separate database and remains locked unless its own Access hostname and all required secrets are configured. Never expose API tokens or secrets in public JavaScript. `SITE_URL`, `SITE_NAME`, and `NODE_VERSION` remain in `wrangler.jsonc`.

Run `npm run deploy:preview` for a manual preview, or merge a verified branch into `main` for the existing Git deployment. `npm run deploy:production` is also available for explicitly authorized manual releases. Verify public pages, game, content API, and the owner login redirect after publishing. Both environments fail closed if their Worker cannot execute.

## Writing and formatting

The visual editor supports bold, italic, underline, strikethrough, three heading levels, font sizes from 14 to 48 px, left/centre/right/justified alignment, bullet and numbered lists, quotes, links, code blocks and dividers. Select text and use the toolbar, or use Ctrl/Cmd+B, I, U and Z. Table insertion lets you choose rows, columns and a header row. Inside a table, the table menu adds/removes rows and columns, toggles headers, merges selected cells, splits cells and removes the table. Drag across cells to select several.

Pasting formatted text and tables preserves common inline styles. Unsupported page elements and styles are removed. Clipboard HTML is parsed as data before being passed to the editor, retaining the site's existing content security policy. This is an article editor, not a full Word layout engine or DOCX import tool.

Existing Markdown is displayed visually without rewriting its stored text. Previewing, switching language, or changing metadata leaves it unchanged. Editing the visual body stores a structured rich-text document; its toolbar and undo/redo handle formatting afterwards. Markdown source mode remains available until a body is edited visually. The server validates document nodes, links, attributes and size, and the reader uses a shared renderer with fixed CSS classes. An old editor tab cannot overwrite a rich post as Markdown.

Apply migrations/0003_rich_text.sql to each database **before deploying the new Worker**. It adds body_format with the default markdown; existing bodies, references and images are unchanged. Use the preview migration command above first, verify the preview, then apply production before merging. The local server applies migrations automatically and builds its local editor bundle on startup. Restart it after changing dependencies or editor/toolkit.js.

The editor uses locally bundled open-source Tiptap/ProseMirror and parse5. No paid editor service, API key or AI call is involved. Run npm run test:rich-editor-browser against a local server for formatting, table operations, real clipboard HTML, recovery, legacy content, publication and bilingual/mobile checks.

## Images in articles

In the owner editor, place the cursor in the text and choose **Add image**, paste a copied image/screenshot, or drop a file. Multiple files are inserted in order. Image blocks show the actual image while writing, with small/medium/full width, left/centre/right alignment, captions, optional screen-reader descriptions, move/remove, and undo/redo. Preview uses the same renderer as the public article. Click an image to change its size, alignment, caption or description, or to move/remove it. Older Markdown images remain compatible.

PNG, JPEG and WebP inputs can be up to 20 MB. Files over the existing 1 MB upload limit are resized/compressed in the browser before uploading; GIFs keep their animation and must be at most 1 MB. Each batch accepts up to 12 files. Saving and article switching wait for pending uploads; partial batch failures preserve successful images and existing text. Images copied as actual clipboard files can be pasted; safe image URLs in pasted HTML remain remote images and are not copied into site storage.

Uploads reuse the authenticated, origin-checked /api/admin/media endpoint and existing D1 media table. Image uploads need no new service or hosting binding. Media URLs are public opaque /media/UUID URLs, as with cover uploads; unpublished article text remains restricted to the editor. Removing an image from an article does not delete its stored file or break another article using it.

Legacy Markdown image lines use standard ![description](<url> "caption") syntax with an optional {size=medium align=center} suffix; rich documents store these attributes as image nodes. Only fixed size/alignment choices are rendered as CSS classes. Raw HTML is escaped; image URLs allow local paths or HTTPS and reject credentials, scripts, SVG data URLs and protocol-relative links. Code blocks and inline code do not render image syntax.

Run npm run test:editor-browser with the local server running for cursor insertion, real system clipboard paste, drop/batch ordering, image controls, undo, upload failure/locking, compression, exact save/reload, public rendering, mobile and bilingual checks. The mutation suite requires a loopback server and never creates test articles on production.

## References in articles

The editor has a separate **References** field below the body. Paste one reference per line, or leave a blank line between references that span several lines. Copied numbered/bulleted lists are supported. Plain HTTP(S) URLs become links; `[label](https://example.com)` is also supported. Other text, including HTML, stays plain text. The preview and public article share the same renderer.

References appear below the body in smaller sans-serif type with a numbered list. The section starts collapsed, works with mouse or keyboard, and follows the English/Chinese interface setting. An empty field produces no section. Draft saves, publishing, editing and local recovery include references. An older editor that omits the new field preserves existing references; an explicit empty value clears them.

Apply `migrations/0002_article_references.sql` to preview and production **before deploying the updated Worker**. It adds the `references_text` column with an empty default; existing article bodies and media are unchanged. Use the migration commands above, first preview then production. The local server now tracks and applies migration files on startup, including upgrades of existing local databases.

Run `npm run test:references-browser` against the local server for real clipboard paste, save/reload, recovery, preview, publishing, links, keyboard collapse, empty sections, bilingual labels, and mobile layout. This suite removes its own local test article afterwards. Unit tests also cover database upgrades, validation, old-editor compatibility and escaping.

## Verification

```sh
npm run check
npm test
npm run build:pages
# With the local server running and Chrome installed:
npm run test:browser
```

`TEST_BASE` overrides the local URL; `CHROME_PATH` overrides the Chrome executable. Browser checks cover English/Chinese persistence, hover and drag, the complete tutorial on desktop and mobile, tutorial save isolation, real AI turns, reload, rules, reduced motion, and drafting/publishing/unpublishing. Browser tests create draft posts with the prefix `janus-browser-check-` in the local database. Screenshots go to `.local/screenshots`.

The engine suite plays 270 seeded matches across all nine deck matchups, checks card conservation and resources after every action, and covers blocking, new crew, shared progress, final-round scoring, fatigue, and hidden information. Additional checks cover the tutorial's legal action sequence and translated game logs. These verify correctness, not final competitive balance.

## Game and AI

### Candle Flight

/play/candle-flight is a pixel arcade game with four annual courses: NVIDIA, Tesla, Apple, and Bitcoin. Each new course covers the past year ending today in Singapore time. A GitHub Actions job retrieves the latest completed daily candles from Yahoo Finance (equities) and Coinbase Exchange (BTC-USD) after daily closes (00:17, 20:17, and 21:17 UTC, covering US daylight saving changes). It validates the complete annual OHLC data before committing the refreshed snapshot; the existing Pages Git integration deploys it. The public /api/flight/market?symbol=NVDA endpoint reads that snapshot, rebases the annual range to today in Singapore, allows only four assets, and caches each asset/date for five minutes. Visitors never query the finance providers. Stock sessions must be closed; Bitcoin UTC days must be complete. Holidays and weekends are not filled with invented candles.

The candle body (open to close) is the passable window. A fixed linear scale anchored to the first opening price maps 1% of that price to 20 world units; future extrema never compress earlier moves. Bodies, wicks, and overnight gaps retain their actual proportions. A smooth vertical camera follows the pilot and looks toward the next candle. There are no screen-edge death boundaries. The desktop playfield fills the available width, with a height that adapts to the viewport. Its canvas follows the actual aspect ratio without stretching. Columns are 42 world units wide; the pilot remains small. A 2-unit centre hitbox, 10-unit vertical edge allowance, and 16-unit solid column core make edge grazing forgiving without changing the displayed prices.

Click the canvas, tap, or press Space, Up, or W to flap once. Each press cancels downward velocity and adds a small upward impulse; separate rapid presses can climb higher, up to a speed cap. Holding does not repeat. Gravity restores a capped fall. P or Escape pauses, and losing focus pauses automatically. Touch devices in portrait show a rotate prompt. Turning to portrait mid-flight pauses and saves, and returning to landscape requires explicit resume. Landscape phones devote the screen to the game and controls; desktop keeps the compact title and asset strip above the wide playfield. Camera position and gameplay remain independent of screen orientation.

Each flight freezes its full dataset. The latest unfinished run is saved in this browser on progress, pause, and exit; continuing it restores the same course even if the feed has since changed. Best scores are separate for this control version, each asset, and annual date range. Earlier flight saves migrate to their last completed candle; new saves retain exact world and camera coordinates. No account or cross-device saves are required. Finishing a year takes roughly 8–12 minutes.

Failed sync jobs leave the last valid snapshot in place. Updates older than 26 hours are explicitly labelled as delayed, with their actual dates and an update button. Provider URLs and sync time are preserved in public/flight/market-data.json. Refresh manually with npm run data:flight or the Update flight data workflow. Scheduled jobs can run late, and public-repository schedules can be disabled after prolonged inactivity; the visible sync date remains the source of truth. The game is a historical replay, not a live quote feed.

The game uses original generated pixel caricatures and Silkscreen, distributed under the SIL Open Font License in public/assets/fonts/OFL.txt. Gameplay runs locally, with no model API calls or per-move token usage. Loading a course reads the synced data; flapping makes no network requests. The test controller verifies the current four annual courses using separate tap inputs only; automatic play is not included in the game. Future extreme moves are retained even if they make a course very difficult, and gameplay tests do not block valid market-data updates.

Run npm run test:flight-browser against the local server (TEST_BASE overrides its URL) for full-year victory via real inputs, crash/retry, saving and continuing after reload, dates, fallback notices, language switching, portrait gating, landscape touch, rotation pause, full-width desktop layout, and navigation. Browser tests use a pinned market snapshot for repeatability. Deployment checks separately exercise the actual deployed API; the sync workflow exercises the external providers. Unit tests cover complete annual geometry, physics, save validation, date boundaries, completed-session filtering, and cache/fallback behavior.

### Strata

`public/game/cards.js` defines card mechanics and preset decks. `catalog.js` supplies simple English/Chinese names and descriptions. `engine.js` validates state transitions. `ai.js` chooses legal moves using the public board and its own hand; it cannot see the player's hand, private deck orders, future mine cards, or seed. Survey reveals only its user's forecast.

The AI runs in the browser. **No LLM API calls or per-move token usage.** This version has one AI difficulty and local matches, with no multiplayer, cross-device saves, public user registration, or custom deck editor. New games replace the browser's saved match; tutorials never do. Existing `oblique-strata-v1` saves are read and migrated to `janus-strata-v1` on the next successful save.

## Source layout

| Path | Purpose |
| --- | --- |
| `public/` | Website, owner editor, browser game |
| `worker/` | Authenticated API and Pages routing |
| `migrations/` | D1 schema |
| `dev/` | Loopback-only Node/SQLite server |
| `tests/` | Game, translation, and security checks |
| `scripts/` | Build and browser validation |

The coin and project cover were generated for this site; the pixel game sprites are original. The original root `index.html` and `assets/` are legacy files. Only the generated `dist/` directory is deployed.

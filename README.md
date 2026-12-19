# Phasmolog

Phasmolog is a browser-based investigation journal for **Phasmophobia**. Track evidence, ghost behavior, and hunt history to narrow down the list of possible ghosts. Use the journal on your own or share a live investigation with up to three other players.

The [technical architecture documents](docs/architecture/README.md) describe the application and the rule engine in French. Run `deno run -A docs/architecture/build.ts` to generate both PDFs.

## Run locally

The [standalone investigation engine](src/domain/rules/README.md) includes a dependency graph, rule sources, test instructions and examples for shared investigations. The UI uses one graph per investigation for live diagnostics, the guide, wiki, room tracking and contract settings.

Use Deno 2.9+ for the TypeScript and Svelte 5 application.

Open a terminal in the repository root and run the following commands.

```sh
deno install
deno task dev
```

Open the URL Vite prints in the terminal, usually `http://localhost:5173`. Vite reloads your changes automatically. Press `Ctrl+C` to stop the server.

- `deno install` installs the versions recorded in `deno.lock`. Run it again when the lockfile changes.
- For subsequent sessions, run `deno task dev`.

## Use the journal

Open **Contract settings → General → Language** to switch between English and French. The journal keeps your investigation open. The language is saved in this browser under `phasmo.language` and each player can choose independently.

On first use the app checks browser language preferences and defaults to French. Vite loads one translation file at startup. Switching languages downloads the other file once per session. If the English download fails at startup, the app requests French.

1. Choose a difficulty in **Contract settings**. Changes apply immediately. Enter a profile name and click **Save**, or leave the name blank for a numbered profile. Reusing an existing name requires confirmation.
2. In **Evidence**, mark each clue as confirmed or ruled out. Select the same option again to clear it.
3. Use **Hunt** and **Behaviors** to narrow the list. In **Results**, answer the suggested question or skip it if you're unsure. Under **Ghosts**, open a profile for more tests or exclude a ghost manually.
4. Open **Favorite room** from **Results**. Choose rooms or areas from the list and add them one at a time. Compare readings across passes, then confirm the favorite room when you're sure.
5. Start the session timer and log hunts, sightings, and sanity readings. When an entry offers **Use to filter**, select it to apply that observation to the candidate list.

In the tracker, choose **Event or note** to log a timed event or a shared note. Filter history by type and author. For witness reports, select a player and reuse the incident number for the same observation. Reports do not change the observation checkboxes. Editing a timestamp replays the investigation.

Select a map in the tracker or enter its size manually. Use **Locate at hunt start** to record positions at the exact second of a hunt. Enter direct distances and path lengths separately. Leave unobserved values blank. Only mark a snapshot complete if it accounts for everyone in the investigation area.

Open **Ghost states** in the tracker to follow seven time-dependent ghost profiles. Choose the current timer or a hunt start. Base speeds are shown at 100%. The selected view stays local. Use the shortcuts to log observations.

### Share an investigation over WebSocket

1. The host opens the team panel, creates a session and privately shares the eight-character code. Anyone with the code can join and edit the journal until the room fills or closes.
2. Up to three guests choose **Join**, enter the same code and wait for confirmation. No account is required.
3. Keep the host tab open. The team panel lists connected players, reserved seats and open slots. Use **Leave** to release a seat immediately. Ending the session as host restores each guest's solo journal.

When switching networks, leave the tab open. Both guests and the host retry automatically after 1, 2, 4, 8 and then 15 seconds between attempts, for up to one minute. A private token held in tab memory restores the same seat. Reloading the page loses this token. After the host returns, guests receive a fresh snapshot and replay compatible pending edits from the same round.

In the tracker, enter up to four players in arrival order. Save readings together to calculate the living players’ average at one timestamp. Only confirm a Banshee target when its sanity should affect the diagnosis.

Room participants can set a public nickname and optionally link their seat to one player. This sets the default author for new entries. Anyone can still edit all players. Losing the WebSocket connection leaves in-game status unchanged. Deploy the Worker and web client together (phasmo.v4, rules 4.4) and refresh older tabs.

The host validates edits and resolves conflicts. Cloudflare relays the messages over WebSocket. The relay can read their contents but does not store the investigation. An initial snapshot is followed by per-guest changes, with full snapshots for new rounds, conflicts or large changes. If the host does not return before the reservation expires, the room closes.

For local multiplayer, run `deno run -A npm:wrangler dev --local --port 8787` from the repository root. Open the Wrangler URL in separate browser profiles, or use the Vite development server with Wrangler running on port 8787. The static preview alone supports solo play.

## Find your way around the code

| Path | Responsibility |
| --- | --- |
| `src/main.ts` and `src/App.svelte` | Application startup and page layout |
| `src/components/` | Svelte components and dialogs |
| `src/components/ui/` | Reusable buttons, icons, headings, tags, dialog headers, and filters |
| `src/theme.css` | Tailwind theme, including the high-contrast palette and responsive breakpoints |
| `src/app.css` and `src/styles/` | Tailwind entry point, cascade layers, and shared component rules |
| `src/ui/` | UI controllers, event handling, and DOM updates |
| `src/i18n/` | Language selection, i18next and lazy-loaded JSON catalogs |
| `src/domain/catalog.ts` | Ghosts, evidence, and behaviors |
| `src/domain/investigation.ts` | Filtering, ranking, and suggested investigation steps |
| `src/domain/contracts.ts` | Contract settings and reward calculations |
| `src/domain/journal.ts` | Journal event types and validation |
| `src/sync/` | WebSocket client, session management, message validation and change merging |
| `worker/` | WebSocket upgrades and one hibernating Durable Object per room |

Start in `src/domain/` when changing a deduction rule. To change how the result appears, look for the corresponding Svelte component and its controller in `src/ui/`. Keep DOM access out of the domain and networking modules.

### Reusing controls

Use `Button` for standard actions. Choose a `variant` for the action and a `size` for its dimensions. Buttons default to `type="button"`, so set `type="submit"` explicitly in forms. Give icon-only buttons a translated accessible name.

`CloseButton` closes its nearest native dialog. `RemoveButton` accepts a translated `confirmation` for two-step removal and cancels that confirmation on blur. Keep shared investigation state in the controller and local interaction state in the component. Pass display data to Svelte through `view` and use callbacks for actions.

Use `Disclosure` for native expandable sections, `Counter` for live counts and `Feedback` for controller messages. The [UI reference](docs/architecture/UI.md) describes the shared tokens, states and responsive checks.

## Preview and verify a production build

```sh
deno task build
deno task preview
```

Vite writes the production files to `dist/`. Open the preview URL printed in the terminal. Rebuild after changing the source to see those changes in the preview.

For the optional browser checks, install Playwright locally with `deno add --dev npm:playwright`, run `deno run -A npm:playwright install chromium`, then `deno task test:ui`. Append `--screenshots` to save previews in `output/ui/`. The suite intercepts the room WebSocket locally.

Run `deno task check` to type-check the TypeScript modules and unit tests. Run `deno task test` to check translation keys and verify that Vite keeps the catalogs in separate dynamic chunks. To inspect requests manually, open the Network panel and reload the preview. Only one of `fr-*.js` and `en-*.js` should load. Select the other language and check that its file appears then.

Use `$tr(...)` in Svelte and `tr(...)` in TypeScript. Keep the existing IDs and option values stable for saved profiles and multiplayer compatibility. Add new messages to both files in `src/i18n/locales/`.

For a quick manual check, start a fresh investigation with the default settings. You should see 30 candidates initially and 13 after confirming EMF Level 5. If you change synchronization, connect two separate browser sessions and verify that edits propagate in both directions.

## Deploy to Cloudflare

The Wrangler build uses `npx` to run a pinned Deno version, so Cloudflare only needs Node.js and npm preinstalled.

After installing dependencies, run a dry run from the repository root to verify the configuration without publishing.

```sh
deno run -A npm:wrangler deploy --dry-run
```

To publish, sign in with a Cloudflare account authorized to deploy **phasmolog**.

```sh
deno run -A npm:wrangler login
deno run -A npm:wrangler deploy
```

### Free plan and failure behavior

Verify **Workers Free** in the Cloudflare dashboard before deployment. Wrangler cannot select or enforce the account plan. The first deployment registers the SQLite-backed `Room` class. Do not remove the migration on later builds.

- Wrangler builds `dist/`. The page, scripts, styles and translations use static asset delivery. Only `/api/room` explicitly runs the Worker first. No multiplayer requests are made on startup.
- A room uses the WebSocket Hibernation API. Browsers ping every 20 seconds. Automatic pong replies do not wake the object. One room alarm checks for 45 seconds of silence and expires temporary reservations after 60 seconds. Recovery temporarily stores the seat number, private token, connection ID, expiration, rules version and optional public identity in SQLite. Alarms and storage operations count toward the free quotas.
- Upgrade attempts are limited to 20 per IP per minute per Cloudflare location. Each guest can send up to 12 messages per second, the host up to 60. These limits reduce abuse but cannot prevent quota exhaustion.
- If an upgrade fails, the user can continue in solo mode. An interrupted established connection or a 15-second acknowledgement timeout starts bounded recovery. Unsent guest edits may be lost if recovery fails. Initial connection failures do not trigger retries.
- To check fallback, block `/api/room` in the browser, reload the app and try to create a room. Verify that evidence selection and the session timer still work.

See [Durable Objects quotas](https://developers.cloudflare.com/durable-objects/platform/pricing/) and [static asset billing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/).

## Task list

- [x] Skip the ghost speed question in the investigation guide if no hunt has occurred.
- [x] Replace WebRTC with WebSocket rooms and preserve solo play during quota failures.
- [ ] Add project skills to guide development and document coding conventions.
- [ ] Write a technical architecture document.
- [x] Integrate Tailwind CSS.
- [ ] Harden application security and test the app in Docker.
- [x] Delete the room's Durable Object storage and alarm when the host ends sharing or the reconnect window expires.
- [x] Disable Cloudflare observability for the Worker and its Room Durable Objects.

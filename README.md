# Phasmolog

Phasmolog is a browser-based investigation journal for **Phasmophobia**. Track evidence, ghost behavior, and hunt history to narrow down the list of possible ghosts. Use the journal on your own or share a live investigation with up to three other players.

The [technical architecture documents](docs/architecture/README.md) describe the application and the rule engine in French. Run `node docs/architecture/build.mjs` to generate both PDFs.

## Run locally

The [standalone investigation engine](src/domain/rules/README.md) includes a dependency graph, rule sources, test instructions and examples for shared investigations. The UI uses one graph per investigation for live diagnostics, the guide, wiki, room tracking and contract settings.

This guide covers the **Svelte 5** version. Use **Node.js 24** with npm. If you manage Node.js versions with NVM, check the active version with `node -v`.

Open a terminal in the repository root and run the following commands.

```sh
npm ci
npm run dev
```

Open the URL Vite prints in the terminal, usually `http://localhost:5173`. Vite reloads your changes automatically. Press `Ctrl+C` to stop the server.

- `npm ci` installs the versions recorded in `package-lock.json`. Run it again when the lockfile changes.
- For subsequent sessions, run `npm run dev`.

## Use the journal

Open **Contract settings → General → Language** to switch between English and French. The journal keeps your investigation open. The language is saved in this browser under `phasmo.language` and each player can choose independently.

On first use the app checks browser language preferences and defaults to French. Vite loads one translation file at startup. Switching languages downloads the other file once per session. If the English download fails at startup, the app requests French.

1. Choose a difficulty in **Contract settings**. Changes apply immediately. To keep them, select **New profile** and **Save** for a numbered profile, or select an existing profile and confirm the replacement.
2. In **Evidence**, mark each clue as confirmed or ruled out. Select the same option again to clear it.
3. Use **Hunt** and **Behaviors** to narrow the list. In **Results**, answer the suggested question or skip it if you're unsure. Under **Ghosts**, open a profile for more tests or exclude a ghost manually.
4. Open **Favorite room** from **Results**. Choose rooms or areas from the list and add them one at a time. Compare readings across passes, then confirm the favorite room when you're sure.
5. Start the session timer and log hunts, sightings, and sanity readings. When an entry offers **Use to filter**, select it to apply that observation to the candidate list.

### Share an investigation over WebRTC

The host opens the team panel in the journal they want to share. Exchange the complete codes through your preferred messaging app.

| Step | Host | Guest |
| --- | --- | --- |
| 1 | Create an invitation and send the code to the guest. | Open the team panel and choose to join a session. |
| 2 | Keep the journal open. | Paste the invitation, generate a response, and send the response code back to the host. |
| 3 | Paste the response and connect the player. | Wait for confirmation that the journal is in sync. |

Repeat the exchange for each guest. The host must keep the tab open throughout the session. When guests leave, the app restores their local investigations.

Phasmolog uses WebRTC with a STUN server. No TURN relay is configured, so some networks may block direct connections even when both codes are valid.

## Find your way around the code

| Path | Responsibility |
| --- | --- |
| `src/main.js` and `src/App.svelte` | Application startup and page layout |
| `src/components/` | Svelte components and dialogs |
| `src/components/ui/` | Reusable buttons, icons, headings, tags, dialog headers, and filters |
| `src/theme.css` | Tailwind theme, including the high-contrast palette and responsive breakpoints |
| `src/app.css` and `src/styles/` | Tailwind entry point, cascade layers, and shared component rules |
| `src/ui/` | UI controllers, event handling, and DOM updates |
| `src/i18n/` | Language selection, i18next and lazy-loaded JSON catalogs |
| `src/domain/catalog.js` | Ghosts, evidence, and behaviors |
| `src/domain/investigation.js` | Filtering, ranking, and suggested investigation steps |
| `src/domain/contracts.js` | Contract settings and reward calculations |
| `src/domain/journal.js` | Journal event types and validation |
| `src/rtc/` | WebRTC transport, session management, message validation, and change merging |

Start in `src/domain/` when changing a deduction rule. To change how the result appears, look for the corresponding Svelte component and its controller in `src/ui/`. Keep DOM access out of the domain and networking modules.

### Reusing controls

Use `Button` for standard actions. Choose a `tone` for the action and a `shape` for its size. Buttons default to `type="button"`, so set `type="submit"` explicitly in forms. Give icon-only buttons a translated accessible name.

`CloseButton` closes its nearest native dialog. `RemoveButton` accepts a translated `confirmation` for two-step removal and cancels that confirmation on blur. Keep shared investigation state in the controller and local interaction state in the component. Pass display data to Svelte through `view` and use callbacks for actions.

## Preview and verify a production build

```sh
npm run build
npm run preview
```

Vite writes the production files to `dist/`. Open the preview URL printed in the terminal. Rebuild after changing the source to see those changes in the preview.

Run `npm test` to check translation keys and verify that Vite keeps the catalogs in separate dynamic chunks. To inspect requests manually, open the Network panel and reload the preview. Only one of `fr-*.js` and `en-*.js` should load. Select the other language and check that its file appears then.

Use `$tr(...)` in Svelte and `tr(...)` in JavaScript. Keep the existing IDs and option values stable for saved profiles and multiplayer compatibility. Add new messages to both files in `src/i18n/locales/`.

For a quick manual check, start a fresh investigation with the default settings. You should see 30 candidates initially and 13 after confirming EMF Level 5. If you change synchronization, connect two separate browser sessions and verify that edits propagate in both directions.

## Deploy to Cloudflare

After installing dependencies, run a dry run from the repository root to verify the configuration without publishing.

```sh
npx wrangler deploy --dry-run
```

To publish, sign in with a Cloudflare account authorized to deploy **phasmolog**.

```sh
npx wrangler login
npx wrangler deploy
```

The `wrangler.toml` configuration tells Wrangler to run `npm run build` and serve only the contents of `dist/`. Git ignores this generated directory.

## Task list

- [x] Skip the ghost speed question in the investigation guide if no hunt has occurred.
- [ ] Optimize the Session Description Protocol (SDP) payloads exchanged during WebRTC setup.
- [ ] Add project skills to guide development and document coding conventions.
- [ ] Write a technical architecture document.
- [ ] Create a logic matrix mapping evidence and behaviors to ghost filtering rules.
- [x] Integrate Tailwind CSS.
- [ ] Use only signaling and STUN for WebRTC connection setup.
- [ ] Harden application security and test the app in Docker.

# Pomofocus local clone

An open-source, offline-first Pomodoro timer for **Windows, Linux and macOS**, inspired by the Pomofocus desktop app. Tasks, settings and session history are stored on your device only.

## Install

Download the latest installer from the **Releases** page:

| OS | File |
| --- | --- |
| Windows | `.exe` installer, or the portable `.exe` (no install) |
| Linux | `.AppImage` (any distro: `chmod +x` then run), `.deb` (Debian/Ubuntu), `.rpm` (Fedora/openSUSE) |
| macOS | `.dmg` (Intel and Apple Silicon) |

The installers are unsigned, so Windows SmartScreen and macOS Gatekeeper will warn the first time you open them (macOS: right-click → Open).

## Build from source

```bash
npm install
npm run app          # run the desktop app
npm run dist         # build an installer for the OS you are on (output in dist/)
```

Cross-building is unreliable, so use the included GitHub Actions workflow to get all three OSes: push a tag like `v3.3.0` and it publishes every installer to a GitHub Release.

The desktop app serves its UI from an internal `app://` address rather than a network port, so nothing is exposed on your machine.

## Run in a browser instead

Run `npm start` (or `node server.js`; set `PORT`/`HOST` to override) and open `http://127.0.0.1:4173`. The local server is needed for Notion imports; the rest of the app stays on this device. The Google Fonts import is optional; system fallbacks keep the page usable offline.

## Included

- Focus, short break, and long break timers; pause, resume, reset, skip, automatic break/focus starts, sound, and desktop notification controls.
- Task list with estimates, completion, project, notes, tags, due dates, and task selection for the current focus session.
- Editable timer lengths, daily pomodoro goal, five color themes, local photo wallpapers (with a one-click **Remove** in Settings → Appearance and wallpaper), a focus-mode dim effect, and a seven-day focus report.
- Reusable projects, task templates, task selection, task import from a Notion database, CSV report download, and local session history.
- Subtle task/modal/timer transitions; operating-system reduced-motion preferences are respected.
- Premium-style controls are enabled in this local build: no sign-in or payment flow is connected.

## Target observations

The supplied `/home/kylerpc/Applications/pomofocus/` package is Pomofocus desktop 1.2.0 (Electron wrapper, app package 1.1.0). Its `main.js` loads `https://pomofocus.io/app`; the renderer is not shipped in the ASAR. Static inspection of that wrapper shows a 430×770 default window, always-on-top and all-workspaces toggles, and small/medium/large window presets. The timer and product UI in this clone are an offline recreation; they are not claimed as a pixel-perfect rendering or complete runtime trace of the hosted site.

## Notion setup

Create an internal integration in Notion with read access, then share the task database with that integration. Copy the integration secret and the database data source ID. Start the local server, choose the **N** task toolbar button, and paste both values into the import form. The token is sent to the local helper for that request only; it is not retained or saved. Imported rows are deduplicated by their Notion page ID.

## Sound

Sounds are embedded in `sounds-data.js`, so audio works even if you open `index.html` directly; Notion import still needs `npm start`. Browsers only allow sound after your first click or tap on the page. Button clicks, five built-in alarm ringtones (loudness-normalized), a volume control, preview, and your own uploaded ringtone (mp3/wav/ogg/m4a, up to 3 MB, stored on-device in IndexedDB) are in **Settings → Sound**. The speaker icon in the header mutes everything.

## License

The source code is MIT licensed (see `LICENSE`). The alarm sounds in `sounds/` are **not** covered by that licence: confirm you have the right to redistribute them, or replace them with your own, before publishing.

## Develop

`npm test` runs the server smoke tests. See `PLAN.md` for the audit, decisions, and follow-ups.

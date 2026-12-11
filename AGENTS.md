# AGENTS.md

Guidance for AI coding agents (and humans) working in this repository. Read this before changing anything.

## What this project is

**PomoFocus** is an offline-first Pomodoro timer: focus / short break / long break timers, tasks and projects, reports with
CSV export, themes and wallpapers, sounds and an optional Notion task import. It ships as an **Electron desktop app**
(Windows, macOS, Linux, plus a native Arch package) and the same UI also runs in a plain browser via a tiny Node server.

Core principle: **everything stays on the user's machine.** No analytics, no accounts, no telemetry. The only feature that
touches the network is the optional Notion import. Do not add anything that changes this.

## Repository map

| Path | Role |
| --- | --- |
| `index.html` | The entire UI: markup, CSS and JS in **one file**, no build step. State lives in `localStorage` (`pomo-state`). |
| `audio.js` | Web Audio engine (`Sfx`): UI clicks, alarms, built-in ringtones, custom ringtones stored in IndexedDB. |
| `sounds/`, `sounds-data.js` | Sound assets (mp3) and the embedded data used by the audio engine. |
| `core.js` | Logic shared by the browser server and the desktop app: static-file **allow-list**, CSP, body limit, Notion query. No I/O on `require`. |
| `server.js` | Browser mode: HTTP server on `127.0.0.1:4173` (`npm start`). |
| `main.js` | Electron main process: custom `app://pomofocus` scheme, window creation and state, menus, notifications, external-link handling. |
| `preload.js` | Minimal `contextBridge` exposing `window.desktop = { platform, isDesktop }`. No Node access is exposed to the page. |
| `build/icon.png` | App icon master (1024×1024, transparent, ~10% padding). Used by electron-builder, the window icon and the Arch package. |
| `packaging/arch/` | `PKGBUILD`, launcher, `.desktop` file, `build-local.sh` for the native Arch package (uses the system Electron). |
| `test/smoke.js`, `test/desktop.js` | Server smoke tests and a real-Electron-window test. |
| `.github/workflows/release.yml` | CI: tests, builds installers on native runners, Arch package in an `archlinux` container, attaches to releases. |
| `docs/PACKAGING.md`, `PLAN.md`, `CONTRIBUTING.md` | Packaging/release notes, the original hardening plan, contribution rules. |

## Commands

```bash
npm install
npm run app            # desktop app (Electron, --dev)
npm start              # browser mode at http://127.0.0.1:4173
npm test               # server smoke tests (fast, no display needed)
npm run test:desktop   # real Electron window test; on headless Linux: xvfb-run -a npm run test:desktop
npm run pack           # unpacked build into dist/ (sanity check packaging)
npm run dist           # installers for the current OS (cross-building is unreliable; CI does the real builds)
npm run arch:build     # Arch package from the current checkout (Arch Linux only)
```

Requires Node >= 22.12. Always run `npm test` and `npm run test:desktop` before proposing a change.

## Conventions and rules

- **Keep `index.html` a single file with no build step, no framework, no bundler.** CONTRIBUTING.md is explicit about this.
  The file is dense (long minified-style lines). Make targeted edits (exact-string replacement) rather than reformatting it.
- **Anything that serves files must go through `core.resolveStatic`'s allow-list.** Never serve the project root. Adding a
  new public file means adding it to `PUBLIC` in `core.js` *and* to `build.files` in `package.json`.
- **Security posture:** `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`. Keep the strict CSP in `core.js`.
  Do not expose new Node/Electron capabilities through `preload.js` without a strong reason. External links open in the
  system browser; the window stays locked to `app://pomofocus`.
- **Offline-first:** no new network calls. The Notion import is the only exception and goes through `core.notionQuery`.
- **State persistence:** user data is in `localStorage` (`pomo-state`) and IndexedDB (`pomo-audio`, custom ringtones). Preserve
  backward compatibility when adding fields to `state` (give them defaults; never assume they exist in saved data).
- **Timer is timestamp-based** (`state.endAt`), not tick-counting. Don't reintroduce per-tick counting; `tick()` runs on a
  250 ms interval and only re-renders when the displayed second changes. Per-second work should stay in `renderLite()`.
- **Theming:** colours come from `applyTheme()` (sets CSS variables and the fixed `#bgLayer` background). The page also has
  fixed full-screen layers (`.bg-layer`, `body:before` noise, `body:after` focus-dim). Anything that reserves space at the
  viewport edge (for example `scrollbar-gutter`) can expose the `<html>` background as a visible strip. If you touch the
  `<html>` background, keep it in sync with the dim state (see `applyTheme()`).
- Keep dependencies minimal; the only dev dependencies are `electron` and `electron-builder`.

## Testing notes

- `test/smoke.js` boots `server.js` on a random port and checks the allow-list (traversal attempts must 404), content types,
  CSP header and Notion endpoint validation.
- `test/desktop.js` launches the real Electron window and checks that state survives a restart.
- Electron persists `localStorage` between launches. When scripting the app (for example probing UI state), pass a fresh
  `--user-data-dir=$(mktemp -d)`, otherwise a previously running timer is restored and a scripted "start" click will pause it.
- In headless Linux use `xvfb-run -a`, and add `--no-sandbox --disable-gpu` when launching Electron directly.
- Visual issues (flicker, seams, edges) can be checked by `webContents.capturePage()` and sampling pixels; GPU- and
  fractional-DPI-specific behaviour cannot be reproduced under Xvfb.

## Releasing

1. Bump `version` in `package.json` (and `package-lock.json`) and `pkgver` in `packaging/arch/PKGBUILD`; update version
   references in `README.md`.
2. `npm test && npm run test:desktop`.
3. Merge to `main`, then `git tag vX.Y.Z && git push origin main vX.Y.Z`.
4. CI builds Windows (NSIS + portable), macOS (x64 + arm64 dmg), Linux (AppImage, deb, rpm) and the Arch package, and attaches
   them to a **draft** GitHub Release (installers are unsigned).
5. Review the draft and publish it. The AUR package is updated manually (see `docs/PACKAGING.md`).

Artifact names follow `${name}-${version}-${os}-${arch}.${ext}`; `latest*.yml` and `.blockmap` files are updater metadata.

## Things to avoid

- Don't commit secrets or tokens, and don't write credentials into git remotes or config.
- Don't add telemetry, analytics, remote fonts/scripts beyond what the CSP already allows, or auto-network behaviour.
- Don't replace the single-file UI with a framework or split it into a build pipeline without discussion.
- Don't rewrite or reformat `index.html` / `sounds-data.js` wholesale; diffs should stay reviewable.
- Sound assets still need a licence check (see `PLAN.md`); don't add new third-party audio without confirming its licence.

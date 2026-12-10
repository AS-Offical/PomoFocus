# Production plan

## Audit: what exists
Single-file vanilla JS app (`index.html`, ~46KB) plus a Node helper (`server.js`) for Notion import. State lives in `localStorage`. Audio is one oscillator `beep()`.

## Issues found (by severity)
**Broken behavior**
1. Timer counts ticks, not time: drifts and stalls in background tabs; a running timer resumed after reload restarts from a stale value.
2. "Auto-start breaks/pomodoros" never start anything (both branches just switch mode).
3. Skip on a focus session awards a full pomodoro and logs full minutes.
4. Ticking sound setup creates a second interval, so the clock runs at double speed when enabled.
5. Report "Pomodoros" is computed from minutes / current duration, which is wrong after a duration change.
6. `Space` toggles the timer while a button has focus (double activation) and while dialogs are open.
7. `render()` writes the whole state, including base64 wallpaper, to storage every second.
8. Invalid CSS (`color:var(--color-ref-01)9`) on empty state and banner text.

**Reliability and security**
9. Corrupt or full `localStorage` crashes startup or fails silently.
10. Notification permission requested on page load (blocked by browsers, poor UX).
11. `server.js` serves every file in the project root (including `server.js`), has no CSP, and never answers oversized bodies.

**Accessibility**
12. Dialogs lack roles, focus return, and focus management; toggles lack switch semantics.

**Audio**
13. Only a sine beep. No UI sounds, no volume, no ringtone choice, no custom upload. Source clips differ by up to 27 dB in loudness.

## Phases
1. **Foundation**: safe storage, timestamp timer, single interval, debounced saves.
2. **Behavior fixes**: items 2, 3, 5, 6, 10.
3. **Audio system** (`audio.js`): Web Audio engine, unlock on first gesture, normalized assets, volume, preview, 5 built-in ringtones, custom upload via IndexedDB (<=3MB, decode-validated).
4. **UI polish**: progress bar on the timer card, tactile press states, hover/focus refinements, dialog semantics, `dvh` sizing.
5. **Hardening**: static allowlist, CSP and security headers, request limits.

## Decisions
- Sounds were loudness-normalized with ffmpeg (EBU R128) and the 15s danger alarm trimmed to 9s with a fade-out.
- Custom ringtones stay on-device in IndexedDB (too large for localStorage).
- No framework or build step: it would add weight with no user benefit at this size.
- Alarm plays once; any click or key press stops it.

## Risks
- iOS/Safari suspend background timers and audio. Mitigation: timestamp-based timer, AudioContext resumed on gesture; a fully reliable background alarm there needs a service worker + push, left out of scope.
- Browsers may block notifications; the in-app alarm and toast remain the primary signal.

## Not done (follow-ups)
Automated tests, PWA/service worker, splitting `index.html` into modules.

## Desktop packaging (v3.3.0)
- Electron shell (`main.js`) serves the existing UI from a custom `app://` scheme: no open port, stable origin so localStorage/IndexedDB persist. Notion import is handled in the same handler via `core.js`, which `server.js` also uses.
- electron-builder targets: Windows NSIS + portable, Linux AppImage/deb/rpm, macOS dmg. Built by GitHub Actions on native runners.
- Wallpaper can now be removed from Settings.
- Open: sound assets need a licence check; installers are unsigned.

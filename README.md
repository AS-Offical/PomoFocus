<p align="center">
  <img src="docs/images/cover1.png" alt="PomoFocus — offline-first Pomodoro timer" width="100%">
</p>

<p align="center">
  <a href="https://github.com/AS-Offical/PomoFocus/releases/tag/v3.4.0"><img alt="Latest release" src="https://img.shields.io/github/v/release/AS-Offical/PomoFocus?include_prereleases&color=b84f40&label=release"></a>
  <a href="https://github.com/AS-Offical/PomoFocus/actions/workflows/release.yml"><img alt="Build" src="https://img.shields.io/github/actions/workflow/status/AS-Offical/PomoFocus/release.yml?label=build"></a>
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-b84f40"></a>
  <img alt="Platforms" src="https://img.shields.io/badge/platforms-Windows%20%7C%20macOS%20%7C%20Linux-444">
  <img alt="Built with Electron" src="https://img.shields.io/badge/built%20with-Electron-47848f">
  <img alt="Offline first" src="https://img.shields.io/badge/offline-first-2e7d32">
</p>

<h1 align="center">PomoFocus</h1>
<p align="center"><b>A calm, offline-first Pomodoro timer for your desktop.</b><br>
Tasks, projects, reports and wallpapers — everything stays on your machine.</p>

---

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/images/screenshot-wallpaper.png" alt="PomoFocus with a Mars wallpaper"><br><sub><b>Your own wallpaper.</b> Use any photo as the backdrop, or remove it to return to the default theme.</sub></td>
    <td width="50%"><img src="docs/images/screenshot-dark.png" alt="PomoFocus in dark mode"><br><sub><b>Dark mode.</b> Easy on the eyes for late sessions; follows your system if you choose Auto.</sub></td>
  </tr>
  <tr>
    <td colspan="2" align="center"><img src="docs/images/screenshot-light.png" alt="PomoFocus in light mode" width="50%"><br><sub><b>Light mode.</b> The classic tomato theme, with a one-click choice of appearance.</sub></td>
  </tr>
</table>

## Features

- **Focus, short break and long break timers** with pause, resume, reset, skip and optional auto-start.
- **Tasks and projects** with estimates, notes, tags, due dates and reusable templates.
- **Reports** for the last seven days of focus, plus CSV export.
- **Themes and wallpapers**: five colour themes, custom themes, light/dark/auto, photo wallpapers (removable any time) and a calm “dim while focusing” mode.
- **Sound**: five alarm ringtones, button sounds, volume control, or upload your own ringtone.
- **Desktop notifications** when a session ends.
- **Optional Notion import** of tasks from a database; this is the only feature that connects to the network.
- **Offline-first and private**: no account, analytics or telemetry. App data stays in local storage on your device.
- **A native desktop app**: remembered window size and position, no browser chrome, single-instance behaviour and accurate timers while minimized.

**Shortcuts** — `Space` start/pause · `Ctrl/Cmd +` `-` `0` zoom · `F11` full screen · `Ctrl/Cmd + Shift + T` always on top · `Ctrl + W` close (Windows/Linux).

## Download v3.4.0

Download the built installers from the **[v3.4.0 release](https://github.com/AS-Offical/PomoFocus/releases/tag/v3.4.0)**. Choose the file for your operating system:

| Platform | Package | Notes |
| --- | --- | --- |
| **Windows x64** | `pomofocus-3.4.0-setup-x64.exe` or `pomofocus-3.4.0-portable-x64.exe` | Unsigned; Windows SmartScreen may show a warning on first launch. |
| **macOS Intel** | `pomofocus-3.4.0-mac-x64.dmg` | Unsigned; right-click the app and choose **Open** the first time. |
| **macOS Apple Silicon** | `pomofocus-3.4.0-mac-arm64.dmg` | Unsigned; right-click the app and choose **Open** the first time. |
| **Debian / Ubuntu** | `pomofocus-3.4.0-linux-amd64.deb` | Install with `sudo apt install ./pomofocus-3.4.0-linux-amd64.deb`. |
| **Fedora / openSUSE** | `pomofocus-3.4.0-linux-x86_64.rpm` | Install with your distribution’s package manager. |
| **Other x86_64 Linux** | `pomofocus-3.4.0-linux-x86_64.AppImage` | Make executable with `chmod +x` and run it. |

The release also includes updater metadata and blockmap files for supported auto-update workflows; most users only need the installer/package listed above. Check the release page for any additional packages as CI uploads them.

## Build from source

Requires Node.js 22.12 or newer.

```bash
git clone https://github.com/AS-Offical/PomoFocus.git && cd PomoFocus
npm install
npm run app          # run the desktop app in development mode
npm start            # run the browser version at http://127.0.0.1:4173
npm test             # server/security smoke tests
npm run test:desktop # launches and checks a real Electron window (Linux: xvfb-run -a npm run test:desktop)
npm run dist         # build installers for the current OS into dist/
```

Cross-building is unreliable. Tagged releases are built by GitHub Actions on native Windows, macOS and Linux runners. The Arch package can be built on Arch Linux with `npm run arch:build`; see [docs/PACKAGING.md](docs/PACKAGING.md).

## How the desktop shell works

- The UI is a single `index.html` served from a private `app://` scheme, so **no network port is opened** and the origin is stable (your data persists between launches).
- `main.js` creates a native frame window, remembers its geometry, and deliberately sets **no menu** on Windows and Linux (macOS keeps its standard global menu). Shortcuts that menus would normally provide are handled by the app.
- `preload.js` marks the page as running in the desktop app so the UI can behave like an app (no stray text selection or rubber-band scrolling).
- The renderer is sandboxed with context isolation and no Node access; navigation is locked to the app and external links open in your browser.

## Notion setup (optional)

Create an internal integration in Notion with read access, share your task database with it, then use the **N** button in the task toolbar and enter the integration token and database ID. Notion credentials are used only for this explicit import.

## Project layout

```text
main.js  preload.js  core.js  server.js   desktop shell, shared logic and browser-mode server
index.html  audio.js  sounds/             app UI and audio
build/icon.png                            app icon
packaging/arch/                           PKGBUILD, launcher, .desktop file and local build script
docs/                                     screenshots and packaging notes
test/                                     smoke tests and desktop test
```

## License

Source code: [MIT](LICENSE). The alarm sounds in `sounds/` are **not** covered by that licence — confirm you may redistribute them or replace them with your own before publishing.

PomoFocus is an independent project and is not affiliated with or endorsed by pomofocus.io.

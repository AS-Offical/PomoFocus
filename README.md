<p align="center">
  <img src="docs/images/cover.png" alt="PomoFocus — offline-first Pomodoro timer" width="100%">
</p>

<p align="center">
  <a href="https://github.com/AS-Offical/PomoFocus/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/AS-Offical/PomoFocus?include_prereleases&color=b84f40&label=release"></a>
  <a href="https://github.com/AS-Offical/PomoFocus/actions/workflows/release.yml"><img alt="Build" src="https://img.shields.io/github/actions/workflow/status/AS-Offical/PomoFocus/release.yml?label=build"></a>
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-b84f40"></a>
  <img alt="Platforms" src="https://img.shields.io/badge/platforms-Windows%20%7C%20macOS%20%7C%20Linux%20%7C%20Arch-444">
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
    <td width="50%"><img src="docs/images/screenshot-wallpaper.png" alt="PomoFocus with a Mars wallpaper"><br><sub><b>Your own wallpaper.</b> Use any photo as the backdrop, or remove it to return to the theme colour.</sub></td>
    <td width="50%"><img src="docs/images/screenshot-dark.png" alt="PomoFocus in dark mode"><br><sub><b>Dark mode.</b> Easy on the eyes for late sessions; follows your system if you choose Auto.</sub></td>
  </tr>
  <tr>
    <td colspan="2" align="center"><img src="docs/images/screenshot-light.png" alt="PomoFocus in light mode" width="50%"><br><sub><b>Light mode.</b> The classic tomato theme, with a one-click choice of other colours.</sub></td>
  </tr>
</table>

## Features

- **Focus, short break and long break timers** with pause, resume, reset, skip and optional auto-start.
- **Tasks and projects** with estimates, notes, tags, due dates and reusable templates.
- **Reports** for the last seven days of focus, plus CSV export.
- **Themes and wallpapers**: five colour themes, custom themes, light/dark/auto, photo wallpapers (removable any time) and a calm "dim while focusing" mode.
- **Sound**: five alarm ringtones, button sounds, volume, or upload your own ringtone.
- **Desktop notifications** when a session ends.
- **Notion import** of tasks from a database (optional; the only feature that touches the network).
- **Offline-first and private**: no account, no analytics, no telemetry. Data lives in the app's local storage.
- **A real desktop app**: native window frame with remembered size and position, no browser chrome or menu bar, its own taskbar/dock icon, single instance, accurate timer even when minimised.

**Shortcuts** — `Space` start/pause · `Ctrl/Cmd +` `-` `0` zoom · `F11` full screen · `Ctrl/Cmd + Shift + T` always on top · `Ctrl + W` close (Windows/Linux).

## Install

Grab the latest build from the **[Releases](https://github.com/AS-Offical/PomoFocus/releases/latest)** page.

| Platform | Download | Notes |
| --- | --- | --- |
| **Windows** | `pomofocus-*-setup-x64.exe` (installer) or `…-portable-x64.exe` | SmartScreen warns on first launch because the installer is unsigned: *More info → Run anyway*. |
| **macOS** | `pomofocus-*-mac-x64.dmg` (Intel) / `…-mac-arm64.dmg` (Apple Silicon) | Unsigned: right-click the app → *Open* the first time. |
| **Debian / Ubuntu** | `pomofocus-*.deb` | `sudo apt install ./pomofocus-*.deb` |
| **Fedora / openSUSE** | `pomofocus-*.rpm` | `sudo dnf install ./pomofocus-*.rpm` |
| **Any Linux** | `pomofocus-*.AppImage` | `chmod +x` it, then run it. |
| **Arch Linux** | `pomofocus-*-any.pkg.tar.zst` | See below. |

### Arch Linux (and CachyOS, EndeavourOS, Manjaro…)

PomoFocus ships a native Arch package that follows Arch's Electron guidelines: it depends on the system
[`electron`](https://archlinux.org/packages/extra/x86_64/electron/) package, so Electron/Chromium security updates arrive
through `pacman -Syu` and the package itself is only a few MB.

```bash
# From the release page
sudo pacman -U pomofocus-*-any.pkg.tar.zst

# Or build it yourself from this repository
git clone https://github.com/AS-Offical/PomoFocus.git && cd PomoFocus
makepkg -si -p packaging/arch/PKGBUILD   # release tarball
# or, to package your current checkout:
npm run arch:build && sudo pacman -U dist/pomofocus-*.pkg.tar.zst
```

Once published to the AUR (see [docs/PACKAGING.md](docs/PACKAGING.md)) you will also be able to use `yay -S pomofocus` / `paru -S pomofocus`.

- **Launch:** application menu → *PomoFocus*, or `pomofocus` in a terminal.
- **Update:** `sudo pacman -Syu` (AUR helpers: `yay -Syu`).
- **Uninstall:** `sudo pacman -Rns pomofocus`. Your data in `~/.config/pomofocus` is left in place; delete it for a clean removal.
- **Wayland/X11 flags:** put one flag per line in `~/.config/pomofocus-flags.conf`.

## Build from source

Requires Node.js 22.12 or newer.

```bash
git clone https://github.com/AS-Offical/PomoFocus.git && cd PomoFocus
npm install
npm run app          # run the desktop app (dev mode: reload with Ctrl+R, DevTools with Ctrl+Shift+I)
npm test             # fast server/security smoke tests
npm run test:desktop # launches the real Electron window and checks desktop behaviour (Linux: wrap in xvfb-run -a)
npm run dist         # installers for the OS you are on, written to dist/
```

Cross-building is unreliable, so releases are built by GitHub Actions: push a tag such as `v3.4.0` and every installer
(Windows, macOS, Linux, and the Arch package) is attached to a draft GitHub Release.

You can also run the same UI in a browser with `npm start` and open <http://127.0.0.1:4173>.

## How the desktop shell works

- The UI is a single `index.html` served from a private `app://` scheme, so **no network port is opened** and the origin is stable (your data persists between launches).
- `main.js` creates a native frame window, remembers its geometry, and deliberately sets **no menu** on Windows and Linux (macOS keeps its standard global menu). Shortcuts that menus would normally carry are handled in the main process.
- `preload.js` marks the page as running in the desktop app so the UI can behave like an app (no stray text selection, no rubber-band scrolling).
- The renderer is sandboxed with context isolation and no Node access; navigation is locked to the app and external links open in your browser.

## Notion setup (optional)

Create an internal integration in Notion with read access, share your task database with it, then use the **N** button in the task toolbar and paste the integration token and the database ID. The token is used for that request only and is never saved.

## Project layout

```
main.js  preload.js  core.js  server.js   desktop shell, shared logic, browser-mode server
index.html  audio.js  sounds/             the app UI and audio
build/icon.png                            app icon (1024×1024)
packaging/arch/                           PKGBUILD, launcher, .desktop file, local build script
docs/                                     images and packaging notes
test/                                     smoke tests and real-window desktop test
```

## License

Source code: [MIT](LICENSE). The alarm sounds in `sounds/` are **not** covered by that licence — confirm you may redistribute them or replace them with your own before publishing.

PomoFocus is an independent project and is not affiliated with or endorsed by pomofocus.io.

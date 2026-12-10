## PomoFocus 3.4.0 — a real desktop app

PomoFocus now feels like a native application instead of a website in a window, and Arch Linux gets a first-class package.

### Highlights

- **Native desktop experience.** The browser-style bar is gone: no menu bar on Windows and Linux, a proper native window frame, and the app opens straight into the timer. macOS keeps its standard menu bar.
- **Arch Linux package.** `pomofocus-*-any.pkg.tar.zst` is built with `makepkg` and uses the system `electron`, so Electron and Chromium security updates arrive through `pacman -Syu`. An AUR package is planned.
- **App identity.** Window title, taskbar/dock icon, single-instance behaviour, and the window remembers its size and position.
- **Wallpaper bug fixed.** Adding a task no longer rescales or jumps the background picture.
- **Better dropdowns.** Project and other selects now have a properly placed arrow and consistent light/dark styling; date and number inputs match the theme.
- **Remove wallpaper** button in *Settings → Appearance and wallpaper*.
- **Redesigned README** with screenshots and install guides for every platform.

### Downloads

| Platform | File |
| --- | --- |
| Windows | `pomofocus-3.4.0-setup-x64.exe` (installer) · `pomofocus-3.4.0-portable-x64.exe` |
| macOS | `.dmg` for Intel (x64) and Apple Silicon (arm64) |
| Debian / Ubuntu | `.deb` — `sudo apt install ./pomofocus-*.deb` |
| Fedora / openSUSE | `.rpm` — `sudo dnf install ./pomofocus-*.rpm` |
| Any Linux | `.AppImage` — `chmod +x` then run |
| **Arch Linux** | `pomofocus-3.4.0-1-any.pkg.tar.zst` — `sudo pacman -U pomofocus-*-any.pkg.tar.zst` |

> **Unsigned builds.** Windows SmartScreen shows a warning on first launch (*More info → Run anyway*). On macOS, right-click the app → *Open* the first time.

### Other changes

- Desktop shortcuts without a menu: `F11` full screen, `Ctrl/Cmd +` / `-` / `0` zoom, `Ctrl/Cmd+Shift+T` always on top.
- Right-click cut/copy/paste in text fields; no pinch-zoom or text-selection on app chrome.
- Native Wayland support on Linux.
- Electron updated to 45.7; Node 22.12+ required to build from source.
- New real-window desktop test (`npm run test:desktop`) runs in CI on Linux.

### Known limitations

- The UI still loads its fonts from Google Fonts, so offline it falls back to system fonts.
- The alarm sounds in `sounds/` are not covered by the MIT licence; replace them if you redistribute.
- Windows and macOS builds are unsigned.

**Full changelog:** https://github.com/AS-Offical/PomoFocus/compare/v3.3.0...v3.4.0

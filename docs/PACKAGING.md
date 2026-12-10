# Packaging notes

| Target | Built by | Runtime |
| --- | --- | --- |
| Windows `.exe` (NSIS + portable), macOS `.dmg`, Linux `.AppImage` / `.deb` / `.rpm` | `electron-builder` (see `build` in `package.json`) | Electron is bundled |
| **Arch Linux `.pkg.tar.zst`** | `makepkg` + `packaging/arch/PKGBUILD` | the system `electron` package |

## Why Arch is not just another electron-builder target

electron-builder can emit a `pacman` target, but that wraps a private copy of Chromium in `/opt`. Arch policy is to
share one Electron: the package here is `arch=('any')`, depends on `electron`, installs the app to `/usr/lib/pomofocus`,
a launcher to `/usr/bin/pomofocus`, hicolor icons (16–512 px), a `.desktop` file (`StartupWMClass=pomofocus` so the taskbar
shows the right icon) and the licence. Updates come from `pacman -Syu`; `pacman -R` removes everything it installed.

## Build the Arch package

On Arch: `npm run arch:build` (packages the current checkout into `dist/`), or `cd packaging/arch && makepkg -si`
once a `vX.Y.Z` tag exists on GitHub. CI builds it in a clean `archlinux` container on every push and attaches it to tagged releases.

## Publishing to the AUR (needs your AUR account)

1. Create an account at <https://aur.archlinux.org> and add your SSH public key to it.
2. Tag the release (`git tag v3.4.0 && git push --tags`) so the source tarball exists.
3. Then:

```bash
git clone ssh://aur@aur.archlinux.org/pomofocus.git aur-pomofocus   # empty repo on first use
cd aur-pomofocus
cp /path/to/PomoFocus/packaging/arch/{PKGBUILD,pomofocus.sh,pomofocus.desktop} .
updpkgsums                         # fills in the real sha256 for the tag tarball
makepkg --printsrcinfo > .SRCINFO
namcap PKGBUILD
git add PKGBUILD .SRCINFO && git commit -m "pomofocus 3.4.0" && git push
```

Note: the PKGBUILD reads `pomofocus.sh` and `pomofocus.desktop` from the source tarball (`packaging/arch/`), so they do not
need to be committed to the AUR repo; only `PKGBUILD` and `.SRCINFO` are required.

For each new version: bump `pkgver` (reset `pkgrel=1`), run `updpkgsums`, regenerate `.SRCINFO`, push.

## Release checklist

1. Bump `version` in `package.json` and `pkgver` in `packaging/arch/PKGBUILD`.
2. `npm test && npm run test:desktop`
3. `git tag vX.Y.Z && git push --tags` → CI publishes a **draft** release; review it and click *Publish*.
4. Update the AUR package as above.

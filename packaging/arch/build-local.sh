#!/bin/bash
# Build a .pkg.tar.zst from the CURRENT checkout (no tag/network needed). Run on Arch Linux.
#   bash packaging/arch/build-local.sh        ->  dist/pomofocus-<ver>-1-any.pkg.tar.zst
set -euo pipefail
root="$(cd "$(dirname "$0")/../.." && pwd)"
ver="$(node -p "require('$root/package.json').version")"
work="$(mktemp -d)"; trap 'rm -rf "$work"' EXIT
git -C "$root" ls-files -z | tar -C "$root" --null --transform "s,^,PomoFocus-$ver/," -czf "$work/pomofocus-$ver.tar.gz" -T -
cp "$root"/packaging/arch/PKGBUILD "$work/PKGBUILD"
sed -i -E -e "s|^pkgver=.*|pkgver=$ver|" -e '/^source=/c\source=("pomofocus-$pkgver.tar.gz")' "$work/PKGBUILD"
# Pack the packaging files next to PKGBUILD's source tree (they live inside the tarball already).
( cd "$work" && makepkg -f --noconfirm --skipchecksums ${MAKEPKG_FLAGS:-} )
mkdir -p "$root/dist"; cp "$work"/*.pkg.tar.zst "$root/dist/"
ls -1 "$root"/dist/*.pkg.tar.zst

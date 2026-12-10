#!/bin/bash
# Launcher for PomoFocus. Runs the app with the system-wide Electron.
# Extra Chromium/Electron flags can go in ${XDG_CONFIG_HOME:-~/.config}/pomofocus-flags.conf (one per line, # comments ok).
set -e
_conf="${XDG_CONFIG_HOME:-$HOME/.config}/pomofocus-flags.conf"
_flags=()
if [[ -f "$_conf" ]]; then
  while IFS= read -r line; do
    [[ -n "$line" && ! "$line" =~ ^[[:space:]]*# ]] && _flags+=("$line")
  done < "$_conf"
fi
exec electron /usr/lib/pomofocus "${_flags[@]}" "$@"

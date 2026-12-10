# Contributing

Issues and pull requests are welcome.

```bash
npm install
npm run app     # desktop app (Electron)
npm start       # same UI in a browser at http://127.0.0.1:4173
npm test        # server smoke tests
npm run test:desktop   # real Electron window test (Linux: xvfb-run -a npm run test:desktop)
```

- The UI is intentionally a single `index.html` with no build step. Keep it that way unless there is a strong reason.
- `core.js` holds the logic shared by the browser server and the desktop app. Anything that serves files must go through its allow-list.
- Keep it offline-first: no analytics, no accounts, nothing leaves the device except the optional Notion import.
- Run `npm test` and try the change in both `npm start` and `npm run app` before opening a PR.

## Releasing

Update `version` in `package.json`, then `git tag vX.Y.Z && git push --tags`. GitHub Actions builds Windows, macOS and Linux installers plus the Arch package and attaches them to a draft Release. See `docs/PACKAGING.md`.

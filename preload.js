/* Runs before the page. Tells the UI it is inside the desktop app so it can use app-style
 * behaviour (no text selection on chrome, no rubber-band scroll, etc.). No Node access is exposed. */
const { contextBridge } = require('electron');
contextBridge.exposeInMainWorld('desktop', { platform: process.platform, isDesktop: true });
addEventListener('DOMContentLoaded', () => {
  document.documentElement.classList.add('is-desktop', `platform-${process.platform}`);
});

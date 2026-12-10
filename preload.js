// ============================================================
//  🪨 Pebble Pal — Preload Script (secure bridge)
// ============================================================
// This file runs in a sandboxed context. We don't expose any
// Node APIs to the renderer — the game is pure browser JS and
// uses localStorage for persistence, so no bridge is needed.
// This file exists as a placeholder for future features
// (e.g. file-based saves, native notifications).

const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("pebblePal", {
  platform: process.platform,
  version: (process.argv.find(arg => arg.startsWith("--pebblepal-version=")) || "").slice("--pebblepal-version=".length),
  onReset: (cb) => {
    if (typeof cb !== "function") throw new TypeError("Reset callback must be a function");
    // Do not expose the privileged Electron event or return ipcRenderer.
    ipcRenderer.on("reset-game", () => cb());
  },
});

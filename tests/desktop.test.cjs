const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const test = require("node:test");

test("reset bridge does not expose privileged IPC event or renderer", () => {
  let api, handler;
  const renderer = { on(channel, callback) {
    assert.equal(channel, "reset-game");
    handler = callback;
    return renderer;
  }};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../preload.js"), "utf8"), {
    require: () => ({ contextBridge: { exposeInMainWorld(name, value) {
      assert.equal(name, "pebblePal"); api = value;
    } }, ipcRenderer: renderer }),
    process: { platform: "test", argv: ["--pebblepal-version=1.2.0"] }
  });
  assert.equal(api.version, "1.2.0");
  let received;
  assert.equal(api.onReset((...args) => { received = args; }), undefined);
  handler({ sender: renderer });
  assert.deepEqual(received, []);
});

test("mobile web files and package metadata agree with the desktop", () => {
  const root = path.join(__dirname, "..");
  for (const name of ["index.html", "style.css", "game.js"]) {
    assert.deepEqual(fs.readFileSync(path.join(root, name)), fs.readFileSync(path.join(root, "www", name)), name);
  }
  const pkg = require("../package.json"), lock = require("../package-lock.json");
  assert.equal(lock.version, pkg.version);
  assert.equal(lock.packages[""].version, pkg.version);
});

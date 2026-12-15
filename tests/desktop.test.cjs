const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { version } = require("../package.json");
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
    process: { platform: "test", argv: ["--pebblepal-version=" + version] }
  });
  assert.equal(api.version, version);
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

const read = name => fs.readFileSync(path.join(__dirname, "..", name), "utf8");

test("Capacitor CLI, native bridges and both Swift pins agree", () => {
  const lock = require("../package-lock.json").packages;
  const pinned = lock["node_modules/@capacitor/core"].version;
  for (const name of ["cli", "ios", "android"]) {
    assert.equal(lock["node_modules/@capacitor/" + name].version, pinned, name);
  }
  assert.ok(read("ios/App/CapApp-SPM/Package.swift").includes('exact: "' + pinned + '"'));
  const states = ["CapApp-SPM", "App.xcodeproj/project.xcworkspace/xcshareddata/swiftpm"].map(dir =>
    JSON.parse(read("ios/App/" + dir + "/Package.resolved")).pins.find(pin =>
      pin.identity === "capacitor-swift-pm").state);
  assert.equal(states[0].version, pinned);
  assert.deepEqual(states[1], states[0]);
});

test("native builds share the release version and iOS targets iPhone", () => {
  const ios = read("ios/App/App.xcodeproj/project.pbxproj");
  const gradle = read("android/app/build.gradle");
  const build = gradle.match(/versionCode\s+(\d+)/)[1];
  assert.equal(gradle.match(/versionName\s+"([^"]+)"/)[1], version);
  for (const [key, value] of Object.entries({
    MARKETING_VERSION: version, CURRENT_PROJECT_VERSION: build,
    TARGETED_DEVICE_FAMILY: "1", SUPPORTS_MACCATALYST: "NO",
    SUPPORTS_MAC_DESIGNED_FOR_IPHONE_IPAD: "NO", SUPPORTS_XR_DESIGNED_FOR_IPHONE_IPAD: "NO"
  })) {
    const entries = [...ios.matchAll(new RegExp(key + " = ([^;]+);", "g"))];
    assert.deepEqual(entries.map(m => m[1]), [value, value], key);
  }
  assert.doesNotMatch(read("ios/App/App/Info.plist"), /~ipad/);
});

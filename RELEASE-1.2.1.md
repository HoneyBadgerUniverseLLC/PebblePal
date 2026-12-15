# Pebble Pal 1.2.1

This maintenance update brings the desktop and mobile dependencies up to date.
The game rules and saved pet format are unchanged.

- Desktop builds use Electron 42.11.18 and electron-builder 26.18.0.
- Android and iPhone use Capacitor 8.7.1. Both Swift package locks now match the native bridge.
- The iPhone build uses portrait orientation. Android and iPhone use build number 2.
- Automated checks compare the desktop and mobile assets, release numbers and native dependency versions.

## Before distribution

Run npm ci, npm test and npm audit. Check the packaged app on each target.
Use a test profile to verify an existing pet survives an upgrade and a restart.
Check notifications, haptics and photo export on a physical phone.
Sign the distribution builds separately. No signing credentials belong in Git.

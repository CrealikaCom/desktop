// Launcher updates (electron-updater): checked when the launcher starts and downloaded in the
// background. Installing replaces the executable that running services use, so it waits until none
// is running: the update goes in when the launcher quits, or for a .deb when the user asks for it.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { app } from 'electron';
import electronUpdater from 'electron-updater';
import { installPackage, updateMethod } from './core/updates.js';

const { autoUpdater } = electronUpdater;

// Written by electron-builder into packages installed by the system.
function packageType() {
  try {
    return readFileSync(path.join(process.resourcesPath, 'package-type'), 'utf8').trim();
  } catch {
    return null;
  }
}

// Returns the update that waits for the user: version() is null when there is none.
export function startUpdates({ servicesRunning, onReady }) {
  let ready = null; // a downloaded .deb: { version, downloadedFile }
  const update = {
    version: () => ready?.version ?? null,
    async install() {
      if (await servicesRunning()) throw new Error('Close the running services first');
      if (!(await installPackage(ready.downloadedFile))) return;
      app.relaunch();
      app.quit();
    },
  };
  const method = updateMethod({ packaged: app.isPackaged, packageType: packageType() });
  if (!method) return update;
  autoUpdater.autoInstallOnAppQuit = false;
  // Only the first line of errors: a failed request carries all of its headers.
  autoUpdater.logger = null;
  autoUpdater.on('error', (err) => console.error(`Update check failed: ${String(err.message).split('\n')[0]}`));
  if (method === 'on-request') {
    autoUpdater.on('update-downloaded', (info) => {
      ready = info;
      onReady();
    });
    autoUpdater.checkForUpdates().then((result) => result?.downloadPromise).catch(() => {});
    return update;
  }

  let downloaded = false;
  let decided = false;
  autoUpdater.on('update-downloaded', () => {
    downloaded = true;
  });
  app.on('before-quit', (e) => {
    if (!downloaded || decided) return;
    e.preventDefault();
    decided = true;
    servicesRunning().then(
      (busy) => (busy ? app.quit() : autoUpdater.quitAndInstall(true, false)),
      () => app.quit(),
    );
  });
  autoUpdater.checkForUpdatesAndNotify().catch(() => {});
  return update;
}

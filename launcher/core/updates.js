import { execFile } from 'node:child_process';

// How this install updates itself from GitHub Releases. 'on-quit': the Windows installer and the
// Linux AppImage, replaced when the launcher quits. 'on-request': a .deb, which the system installs
// after asking for a password, so the user starts it. null: macOS builds are not signed yet, and
// updates there need a signed app. CREALIKA_DESKTOP_NO_UPDATES=1 turns updates off.
export function updateMethod({ packaged, packageType = null, platform = process.platform, env = process.env }) {
  if (!packaged || env.CREALIKA_DESKTOP_NO_UPDATES === '1') return null;
  if (platform === 'win32' || (platform === 'linux' && env.APPIMAGE)) return 'on-quit';
  return platform === 'linux' && packageType === 'deb' ? 'on-request' : null;
}

// Installs a .deb with its dependencies; pkexec shows the system password dialog.
// Resolves to false when the user closes the dialog.
export function installPackage(file, { pkexec = 'pkexec' } = {}) {
  return new Promise((resolve, reject) => {
    execFile(pkexec, ['apt-get', 'install', '-y', file], (err, _stdout, stderr) => {
      if (!err) resolve(true);
      else if (err.code === 126) resolve(false);
      else reject(new Error(`The update was not installed: ${stderr.trim().split('\n').at(-1) || err.message}`));
    });
  });
}

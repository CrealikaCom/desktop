const { ipcRenderer } = require('electron');

// Handle the shared header logo for installed services, including older releases.
function openLauncher(event) {
  if (!event.isTrusted || !event.target.closest?.('a.cr-header-brand')) return;
  event.preventDefault();
  ipcRenderer.send('open-launcher');
}

document.addEventListener('click', openLauncher, true);
document.addEventListener('auxclick', (event) => {
  if (event.button === 1) openLauncher(event);
}, true);

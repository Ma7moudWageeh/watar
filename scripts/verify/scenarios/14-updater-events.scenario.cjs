// Scenario 14-updater-events: covers auto-updater IPC command invocations and bidirectional event forwarding to webContents.
'use strict';

module.exports = async function run(h) {
  // 1. Invocations of updater IPC handlers
  await h.call('updater:check', 'updater:check');
  await h.call('updater:download', 'updater:download');
  await h.call('updater:quitAndInstall', 'updater:quitAndInstall');

  // 2. Emit autoUpdater events that trigger webContents.send
  h.emitUpdater('checking-for-update');
  h.emitUpdater('update-available', { version: '9.9.9', releaseNotes: 'notes' });
  h.emitUpdater('update-not-available');
  h.emitUpdater('download-progress', { percent: 42.5 });
  h.emitUpdater('update-downloaded');
  h.emitUpdater('error', new Error('boom'));

  // Allow events to cycle through event loop
  await new Promise((resolve) => setTimeout(resolve, 50));
  await h.dump('after-updater-events');
};

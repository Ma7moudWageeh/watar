'use strict';
const { EventEmitter } = require('events');
const bus = new EventEmitter();
const EVENTS = Object.freeze({
  APP_LAUNCHED: 'app:launched',
  BACKUP_DISPATCHED: 'backup:dispatched',
  TELEGRAM_LINK_CHANGED: 'telegram:link-changed',
});
module.exports = {
  bus,
  EVENTS,
  emit: (name, payload) => bus.emit(name, payload),
  on: (name, fn) => bus.on(name, fn),
  off: (name, fn) => bus.off(name, fn),
};

// Bus de eventos interno -> se expone por SSE en /api/eventos
const { EventEmitter } = require('events');
module.exports = new EventEmitter();

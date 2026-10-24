// A player-facing error with an HTTP status. Routes turn it into
// { ok: false, code, message }.
class GameError extends Error {
  constructor(code, message, status = 400) {
    super(message);
    this.name = 'GameError';
    this.code = code;
    this.status = status;
  }
}

module.exports = { GameError };

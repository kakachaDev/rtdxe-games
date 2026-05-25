/**
 * Scope all `yg_*` localStorage keys to a per-game prefix so multiple games
 * don't collide in the dev stub (the real Playgama SDK scopes per-game on the
 * platform; this makes local dev behave the same way).
 *
 * Must be called BEFORE bridge.init() so the patched prototype is in place
 * when bridge reads/writes storage for the first time.
 *
 * Example: gameId "flag-mines" → "yg_progress" → "yg_flag-mines_progress"
 */
export function scopeLocalStorage(gameId) {
  if (!gameId) return;
  const prefix = `yg_${gameId}_`;
  const _get = Storage.prototype.getItem;
  const _set = Storage.prototype.setItem;
  const _rem = Storage.prototype.removeItem;
  const _scope = k =>
    k.startsWith('yg_') && !k.startsWith(prefix) ? prefix + k.slice(3) : k;
  Storage.prototype.getItem    = function(k)    { return _get.call(this, _scope(k)); };
  Storage.prototype.setItem    = function(k, v) { return _set.call(this, _scope(k), v); };
  Storage.prototype.removeItem = function(k)    { return _rem.call(this, _scope(k)); };
}

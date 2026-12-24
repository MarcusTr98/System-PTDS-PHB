export function kind(r) {
  return r.completed_at ? 'done' : r.status === 'an_toan' ? 'safe' : 'help';
}

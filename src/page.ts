/**
 * Turns the current URL into a key that identifies "the same kind of page".
 * Record IDs in the path are replaced with *, so /patients/48213/note and
 * /patients/99120/note share templates. Query strings are ignored.
 */
const ID_SEGMENT = [
  /^\d+$/, // 12345
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, // UUID
  /^[0-9a-f]{16,}$/i, // long hex
  /^(?=.*\d)[a-z0-9_-]{12,}$/i, // long token containing digits
];

function normalizePath(path: string): string {
  return path
    .split('/')
    .map((seg) => (ID_SEGMENT.some((re) => re.test(seg)) ? '*' : seg))
    .join('/');
}

export function pageKey(loc: Location = location): string {
  let key = normalizePath(loc.pathname) || '/';
  // Single-page apps that route with #/some/path
  if (loc.hash.startsWith('#/') || loc.hash.startsWith('#!/')) {
    key += '#' + normalizePath(loc.hash.replace(/^#!?/, '').split('?')[0]);
  }
  return key;
}

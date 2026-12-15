/** Username rules, shared by the API and the form. */
export const USERNAME_MIN = 3;
export const USERNAME_MAX = 16;
export const USERNAME_COOLDOWN_DAYS = 7;

const RESERVED = ['admin', 'administrator', 'moderator', 'mod', 'support', 'staff', 'solclash', 'official', 'system', 'bot', 'null', 'undefined', 'root', 'team', 'rookie', 'veteran', 'champion'];
// A basic filter, not a complete one: names are also checked after replacing look-alike characters.
const BLOCKED = ['fuck', 'shit', 'bitch', 'cunt', 'nigg', 'fagg', 'rape', 'nazi', 'hitler', 'whore', 'slut', 'pussy'];

const normalize = (s: string) =>
  s
    .toLowerCase()
    .replace(/[_-]/g, '')
    .replace(/0/g, 'o')
    .replace(/[1!|]/g, 'i')
    .replace(/3/g, 'e')
    .replace(/[4@]/g, 'a')
    .replace(/[5$]/g, 's')
    .replace(/7/g, 't');

export type UsernameCheck = { ok: true; name: string } | { ok: false; error: string };

export function checkUsername(raw: unknown): UsernameCheck {
  if (typeof raw !== 'string') return { ok: false, error: 'Enter a username.' };
  const name = raw.trim();
  if (name.length < USERNAME_MIN || name.length > USERNAME_MAX) {
    return { ok: false, error: `Use ${USERNAME_MIN} to ${USERNAME_MAX} characters.` };
  }
  if (!/^[A-Za-z0-9_-]+$/.test(name)) {
    return { ok: false, error: 'Use only letters, numbers, underscores and hyphens.' };
  }
  if (!/[A-Za-z0-9]/.test(name)) return { ok: false, error: 'Include at least one letter or number.' };
  const n = normalize(name);
  if (RESERVED.includes(n) || /^bot\d*$/.test(n)) {
    return { ok: false, error: 'That name is reserved. Pick another one.' };
  }
  if (BLOCKED.some((w) => n.includes(w))) {
    return { ok: false, error: 'That name is not allowed. Pick another one.' };
  }
  return { ok: true, name };
}

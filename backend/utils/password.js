import crypto from 'node:crypto';

/** Readable temporary password: guaranteed to contain letters and digits. */
export function generateTempPassword() {
  const alphabet = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ';
  const digits = '23456789';
  const pick = (set, n) => Array.from({ length: n }, () => set[crypto.randomInt(set.length)]).join('');
  return `${pick(alphabet, 6)}${pick(digits, 3)}${pick(alphabet, 3)}`;
}

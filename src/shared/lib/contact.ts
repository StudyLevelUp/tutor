/** Sri Lankan mobile numbers, as the API accepts them (07XXXXXXXX, 7XXXXXXXX, 947…, +947…). */
const SL_MOBILE = /^(?:\+94|0094|94|0)?(7\d{8})$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** "+94 77 123 4567" -> "+94771234567"; null when it is not a Sri Lankan mobile. */
export function normalizeMobile(raw: string): string | null {
  const match = SL_MOBILE.exec(raw.replace(/[\s()-]/g, ''));
  return match?.[1] ? `+94${match[1]}` : null;
}

export function isEmail(value: string): boolean {
  return EMAIL.test(value.trim());
}

/** Login and password reset take an email or a mobile in one field. */
export function isIdentifier(value: string): boolean {
  return isEmail(value) || normalizeMobile(value) !== null;
}

/** The API's password rule: 8+ characters with a letter and a number. */
export function meetsPasswordRule(value: string): boolean {
  return value.length >= 8 && value.length <= 128 && /\p{L}/u.test(value) && /\d/.test(value);
}

/** "+94771234567" -> "077 123 4567" for display. */
export function formatMobile(e164: string): string {
  const local = e164.replace(/^\+94/, '0');
  return local.length === 10 ? `${local.slice(0, 3)} ${local.slice(3, 6)} ${local.slice(6)}` : e164;
}

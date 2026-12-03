export function isValidEmail(email) {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function isNonEmptyString(val, min = 1) {
  return typeof val === 'string' && val.trim().length >= min;
}

export function toPositiveInt(val) {
  const num = Number(val);
  return Number.isInteger(num) && num > 0 ? num : null;
}

export function toNonNegativeNumber(val) {
  const num = Number(val);
  return Number.isFinite(num) && num >= 0 ? num : null;
}

export function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

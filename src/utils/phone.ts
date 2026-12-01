// Same phone rules as the backend (backend/middleware/orderValidators.js) and the website checkout.

/** "+213 550 12 34 56", "00213550123456" and "0550 12 34 56" all become "0550123456". */
export function normalizePhone(raw: string): string {
  let p = String(raw).replace(/[\s().-]/g, '');
  if (p.startsWith('00213')) p = `+213${p.slice(5)}`;
  if (p.startsWith('+213')) p = `0${p.slice(4)}`;
  return p;
}

/** Algerian mobile (05/06/07 + 8 digits) or landline (02/03/04 + 7 digits), or any international +number. */
export function isValidPhone(raw: string): boolean {
  const p = normalizePhone(raw);
  return /^0(?:[567]\d{8}|[234]\d{7})$/.test(p) || /^\+[1-9]\d{7,14}$/.test(p);
}

// ---- order numbers: VEL-YYMMDD-XXXXXX (alphabet without 0/O/1/I), see backend orderService.generateOrderNumber ----
const ORDER_NUMBER_REGEX = /^VEL-\d{6}-[A-Z2-9]{6}$/;
export const normalizeOrderNumber = (raw: string): string => String(raw).trim().toUpperCase();
export const isValidOrderNumber = (raw: string): boolean => ORDER_NUMBER_REGEX.test(normalizeOrderNumber(raw));

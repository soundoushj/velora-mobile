import type { CheckoutCustomer } from '../types';
import { isValidPhone } from './phone';

export type CheckoutForm = { fullName: string; phone: string; city: string; address: string };
export type CheckoutErrors = Partial<Record<keyof CheckoutForm, string>>;

const hasLetter = (v: string) => /\p{L}/u.test(v);
const noHtml = (v: string) => !/[<>]/.test(v);
const noControl = (v: string) => !/[\u0000-\u001f\u007f]/.test(v);

/** Mirrors backend/middleware/orderValidators.js so most mistakes are caught before a network request. */
export function validateCheckout(form: CheckoutForm): CheckoutErrors {
  const errors: CheckoutErrors = {};
  const check = (key: keyof CheckoutForm, label: string, min: number, max: number, letters: boolean) => {
    const v = form[key].trim();
    if (!v) errors[key] = `${label} is required.`;
    else if (v.length < min || v.length > max) errors[key] = `${label} must be between ${min} and ${max} characters.`;
    else if (!noHtml(v)) errors[key] = `${label} must not contain < or >.`;
    else if (!noControl(v)) errors[key] = `${label} contains invalid characters.`;
    else if (letters && !hasLetter(v)) errors[key] = `${label} must contain letters.`;
  };
  check('fullName', 'Full name', 2, 80, true);
  if (!form.phone.trim()) errors.phone = 'Phone number is required.';
  else if (!isValidPhone(form.phone.trim())) errors.phone = 'Enter a valid phone number, for example 0550 12 34 56.';
  check('city', 'City', 2, 60, true);
  check('address', 'Delivery address', 5, 250, false);
  return errors;
}

export const toCustomer = (form: CheckoutForm): CheckoutCustomer => ({
  fullName: form.fullName.trim(),
  phone: form.phone.trim(),
  city: form.city.trim(),
  address: form.address.trim(),
});

/** The backend requires /^[A-Za-z0-9_-]{16,64}$/ for idempotencyKey. */
export const isValidIdempotencyKey = (k: string): boolean => /^[A-Za-z0-9_-]{16,64}$/.test(k);

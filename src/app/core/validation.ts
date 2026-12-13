import type { PaymentKind } from './payment-methods.service';
import { normalizeVenezuelanPhone, PHONE_ERROR } from './phone';

export const MAX_PRICE = 9_999_999_999.99;
export const MAX_INTEGER = 2_147_483_647;
export const MAX_RATE = 1_000_000_000;

export function usernameError(value: string | null | undefined): string | null {
  return /^[A-Za-z0-9._]{3,24}$/.test(value?.trim() ?? '')
    ? null
    : 'Usa de 3 a 24 caracteres: letras sin tilde, números, puntos o guiones bajos.';
}

export function textError(value: string | null | undefined, max: number, min = 0): string | null {
  const length = Array.from((value ?? '').trim()).length;
  if (length < min) return min === 1 ? 'Completa este campo.' : `Ingresa al menos ${min} caracteres.`;
  return length > max ? `Ingresa como máximo ${max} caracteres.` : null;
}

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function emailError(value: string): string | null {
  const email = normalizeEmail(value);
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? null : 'Ingresa un correo válido.';
}

export function phoneError(value: string): string | null {
  return normalizeVenezuelanPhone(value) ? null : PHONE_ERROR;
}

export function normalizeDocument(value: string): string {
  return value.replace(/\s/g, '').toUpperCase();
}

export function documentError(value: string): string | null {
  return /^[VEJPG]-?\d{6,9}(-?\d)?$/.test(normalizeDocument(value)) ? null : 'Ingresa una cédula o un RIF válido.';
}

export function passwordError(value: string): string | null {
  if (value.length < 8) return 'Ingresa al menos 8 caracteres.';
  return value.length > 1024 ? 'Ingresa como máximo 1024 caracteres.' : null;
}

export function slugError(value: string): string | null {
  return (
    textError(value, 120, 1) ??
    (/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value.trim()) ? null : 'Usa letras minúsculas y números separados por guiones.')
  );
}

export function normalizeReference(value: string, kind: PaymentKind | undefined): string {
  if (kind === 'binance') return value;
  return kind === 'pago_movil' || kind === 'transferencia' ? value.replace(/\D/g, '').slice(0, 20) : value.trim();
}

export function referenceError(value: string, kind: PaymentKind | undefined): string | null {
  if (!kind) return 'Selecciona un método de pago.';
  if (kind === 'efectivo') return null;
  if (kind === 'binance') {
    return /^(?:\d{8,25}|(?:0x)?[a-f0-9]{64})$/i.test(value.trim())
      ? null
      : 'Ingresa un ID de orden de 8 a 25 dígitos o un TxID hexadecimal de 64 caracteres.';
  }
  return /^\d{4,20}$/.test(value.trim()) ? null : 'La referencia solo lleva números (4 a 20 dígitos).';
}

export function numberError(value: unknown, min: number, max: number, decimals?: number): string | null {
  const numeric =
    typeof value === 'number' || (typeof value === 'string' && /^-?\d+(?:\.\d+)?$/.test(value)) ? Number(value) : NaN;
  if (!Number.isFinite(numeric) || numeric < min || numeric > max) return `Ingresa un número entre ${min} y ${max}.`;
  if (decimals !== undefined && Number(numeric.toFixed(decimals)) !== numeric) {
    return decimals === 0 ? 'Ingresa un número entero.' : `Usa como máximo ${decimals} decimales.`;
  }
  return null;
}

export function dateError(value: string): string | null {
  const date = new Date(value + 'T00:00:00Z');
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    value.startsWith('0000') ||
    !Number.isFinite(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  )
    return 'Ingresa una fecha válida.';
  return null;
}

export function buybackOfferError(offer: {
  quantity: number | null;
  price: number | null;
  location: string;
  phone: string;
  notes: string;
}): string | null {
  const quantity = numberError(offer.quantity, 1, MAX_INTEGER, 0);
  if (quantity) return 'Cantidad. ' + quantity;
  if (offer.price !== null) {
    const price = numberError(offer.price, 0.01, MAX_PRICE, 2);
    if (price) return 'Precio esperado. ' + price;
  }
  const location = textError(offer.location, 1000, 1);
  if (location) return 'Ubicación. ' + location;
  const notes = textError(offer.notes, 2000);
  return phoneError(offer.phone) ?? (notes ? 'Notas. ' + notes : null);
}

export function urlError(value: string): string | null {
  const link = value.trim();
  if (!link) return null;
  try {
    if (/^https?:\/\/[^\s/?#]+/i.test(link) && !/[\s\\]/.test(link) && link.length <= 2048 && new URL(link).hostname)
      return null;
  } catch {
    return 'Ingresa una URL http o https válida.';
  }
  return 'Ingresa una URL http o https válida.';
}

export function paymentFieldError(field: string, value: string | undefined, required: boolean): string | null {
  const text = (value ?? '').trim();
  if (!text) return textError(text, 120, required ? 1 : 0);
  switch (field) {
    case 'phone':
      return phoneError(text);
    case 'document':
      return /^([VEJPG]-?)?[0-9]{6,9}(-?[0-9])?$/.test(normalizeDocument(text))
        ? null
        : 'Ingresa una cédula o un RIF válido.';
    case 'account':
      return /^\d{20}$/.test(text) ? null : 'Ingresa los 20 dígitos de la cuenta.';
    case 'email':
      return emailError(text);
    case 'address':
      return /\s/.test(text) ? 'La dirección de billetera no puede contener espacios.' : textError(text, 254);
    default:
      return textError(text, 120);
  }
}

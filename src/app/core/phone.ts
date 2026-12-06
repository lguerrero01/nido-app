export const PHONE_ERROR = 'Ingresa un teléfono válido, ej. 0414-1234567';

export function normalizeVenezuelanPhone(value: string): string | null {
  const match = /^(?:0|\+58)(4(?:12|14|16|22|24|26)\d{7}|2\d{9})$/.exec(value.replace(/[\s-]/g, ''));
  return match ? '+58' + match[1] : null;
}

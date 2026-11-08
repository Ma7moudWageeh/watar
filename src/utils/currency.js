/**
 * Format numeric currency values with Egyptian Pound (EGP) designation.
 */
export function formatCurrency(amount, locale = 'en-US') {
  const num = Number(amount || 0);
  return `${num.toLocaleString(locale)} EGP`;
}

export function formatEgp(amount, locale = 'en-US') {
  return formatCurrency(amount, locale);
}

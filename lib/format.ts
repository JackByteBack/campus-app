export function formatINR(amount: number | null | undefined) {
  if (amount == null || Number.isNaN(amount)) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}

export function normalizePhoneOrUpi(value: string) {
  return value.trim().toLowerCase();
}

// Prices are stored and shown in British pounds (GBP).
export const CURRENCY = "GBP";

export function formatAmount(amount: number): string {
  return `£${amount.toFixed(2)}`;
}

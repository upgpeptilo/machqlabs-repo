// Shared between the admin settings page (server) and checkout (client) — keep it free of server-only imports.

export type PaymentMethod = {
  /** Stable id, never shown to customers */
  id: string;
  /** Name customers see at checkout and that is saved on the order */
  name: string;
  /** File name in /public/images/payment */
  logo: string;
  enabled: boolean;
  /** What the customer pays to: wallet address, $cashtag, email, phone… (shown with a Copy button) */
  details: string;
  /** Optional extra instructions shown under the details */
  instructions: string;
};

export const PAYMENT_METHODS_SETTING_KEY = "payment_methods";

export const paymentLogoUrl = (file: string) => `/images/payment/${encodeURIComponent(file)}`;

/** Every method there is a logo for. Order here is the order shown at checkout. */
export const DEFAULT_PAYMENT_METHODS: PaymentMethod[] = [
  {
    id: "crypto",
    name: "Cryptocurrency",
    logo: "Bitcoin.png",
    enabled: true,
    details: "bc1q2ag6mkjeq368xl9x8ente9hp7g5ff792e0lrct",
    instructions: "Send your payment to this Bitcoin (BTC) address. Use the Bitcoin network only.",
  },
  { id: "zelle", name: "Zelle", logo: "zelle.png", enabled: false, details: "", instructions: "" },
  { id: "venmo", name: "Venmo", logo: "Venmo.png", enabled: false, details: "", instructions: "" },
  { id: "cashapp", name: "Cash App", logo: "Cash App.png", enabled: false, details: "", instructions: "" },
  { id: "paypal", name: "PayPal", logo: "Paypal.png", enabled: false, details: "", instructions: "" },
  { id: "chime", name: "Chime", logo: "Chime.png", enabled: false, details: "", instructions: "" },
  { id: "applepay", name: "Apple Pay", logo: "ApplePay.png", enabled: false, details: "", instructions: "" },
  { id: "googlepay", name: "Google Pay", logo: "Google Pay.png", enabled: false, details: "", instructions: "" },
  { id: "cards", name: "Credit / Debit Card", logo: "Cards.png", enabled: false, details: "", instructions: "" },
  { id: "ach", name: "ACH", logo: "ACH.png", enabled: false, details: "", instructions: "" },
  { id: "banktransfer", name: "Bank Transfer", logo: "BankTransfer.png", enabled: false, details: "", instructions: "" },
  { id: "etransfer", name: "Interac e-Transfer", logo: "e-Transfer.png", enabled: false, details: "", instructions: "" },
];

/**
 * Turns the stored JSON into a full list: every known method is present (in default order),
 * with any saved values layered on top. Bad/missing JSON falls back to the defaults,
 * so checkout keeps working before the admin has ever saved this section.
 */
export function parsePaymentMethods(raw: string | null | undefined): PaymentMethod[] {
  let saved: Partial<PaymentMethod>[] = [];
  try {
    const parsed = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed)) saved = parsed;
  } catch {
    // fall through to defaults
  }

  return DEFAULT_PAYMENT_METHODS.map((def) => {
    const s = saved.find((m) => m && m.id === def.id);
    if (!s) return def;
    return {
      ...def,
      name: typeof s.name === "string" && s.name.trim() ? s.name.trim() : def.name,
      enabled: typeof s.enabled === "boolean" ? s.enabled : def.enabled,
      details: typeof s.details === "string" ? s.details.trim() : def.details,
      instructions: typeof s.instructions === "string" ? s.instructions.trim() : def.instructions,
    };
  });
}

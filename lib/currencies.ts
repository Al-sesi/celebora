export type CurrencyCode = "NGN" | "GHS" | "ZAR" | "KES" | "USD";

export type CurrencyDef = {
  code: CurrencyCode;
  symbol: string;
  label: string;
  /** Minor units per major unit (kobo, pesewas, cents…). */
  factor: number;
};

export const CURRENCIES: Record<CurrencyCode, CurrencyDef> = {
  NGN: { code: "NGN", symbol: "₦", label: "Nigerian Naira", factor: 100 },
  GHS: { code: "GHS", symbol: "GH₵", label: "Ghanaian Cedi", factor: 100 },
  ZAR: { code: "ZAR", symbol: "R", label: "South African Rand", factor: 100 },
  KES: { code: "KES", symbol: "KSh", label: "Kenyan Shilling", factor: 100 },
  USD: { code: "USD", symbol: "$", label: "US Dollar", factor: 100 },
};

export const DEFAULT_CURRENCY: CurrencyCode = "NGN";
export const SUPPORTED_CURRENCIES: CurrencyCode[] = ["NGN", "GHS", "ZAR", "KES", "USD"];

export function isCurrencyCode(value: unknown): value is CurrencyCode {
  return typeof value === "string" && value in CURRENCIES;
}

export function currencyDef(code: string | null | undefined): CurrencyDef {
  return CURRENCIES[(isCurrencyCode(code) ? code : DEFAULT_CURRENCY) as CurrencyCode];
}

export function majorToMinor(amount: number, currency: string | null | undefined): number {
  const { factor } = currencyDef(currency);
  return Math.round((Number(amount) || 0) * factor);
}

export function minorToMajor(minor: number, currency: string | null | undefined): number {
  const { factor } = currencyDef(currency);
  return (Number(minor) || 0) / factor;
}

/** Formats a minor-unit amount, e.g. 2500000 NGN → "₦25,000". */
export function formatMoney(minor: number, currency: string | null | undefined): string {
  const def = currencyDef(currency);
  const value = (Number(minor) || 0) / def.factor;
  const whole = Number.isInteger(value);
  const formatted = value.toLocaleString("en-NG", {
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return `${def.symbol}${formatted}`;
}

/** Paystack expects the amount in the currency's subunit as an integer. */
export function toPaystackAmount(minor: number): number {
  return Math.max(0, Math.round(Number(minor) || 0));
}

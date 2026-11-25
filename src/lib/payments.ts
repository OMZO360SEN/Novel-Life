export const CONTINENTS = [
  {
    id: "europe",
    methods: ["Carte bancaire", "SEPA", "PayPal", "iDEAL", "Bancontact", "Klarna", "MB Way"],
  },
  {
    id: "africa",
    methods: ["Orange Money", "MTN MoMo", "M-Pesa", "Wave", "Airtel Money"],
  },
  {
    id: "americas",
    methods: ["Visa", "Mastercard", "American Express", "PIX", "Mercado Pago", "Interac"],
  },
  {
    id: "asia",
    methods: ["Alipay", "WeChat Pay", "PayPay", "UPI", "GrabPay", "GoPay"],
  },
  {
    id: "oceania",
    methods: ["PayID", "POLi", "Afterpay", "Carte bancaire"],
  },
] as const;

export function formatMoney(cents: number, currency: string, lang: string) {
  try {
    return new Intl.NumberFormat(lang, { style: "currency", currency }).format(cents / 100);
  } catch {
    return `${(cents / 100).toFixed(2)} ${currency}`;
  }
}

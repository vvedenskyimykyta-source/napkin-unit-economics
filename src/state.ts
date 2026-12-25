import { DEFAULTS, type Inputs, type Key } from './model';

export const CURRENCIES = ['$', '€', '£'] as const;
export interface Napkin { cur: string; i: Inputs }

export interface Field { key: Key; label: string; unit: 'money' | 'pct' | 'months'; max: number; step?: number; hint?: string }

export const SHORT: Field[] = [
  { key: 'm', label: 'Price per month', unit: 'money', max: 200 },
  { key: 'y', label: 'Price per year', unit: 'money', max: 1000 },
  { key: 'yShare', label: 'Buyers who take the year', unit: 'pct', max: 100 },
  { key: 'cost', label: 'Ads cost for 1 paying customer', unit: 'money', max: 500, hint: 'Ad spend divided by people who paid. Not installs, not leads.' },
  { key: 'churn', label: 'Monthly buyers who leave each month', unit: 'pct', max: 80 },
  { key: 'renew', label: 'Yearly buyers who renew', unit: 'pct', max: 100 },
  { key: 'fee', label: 'Store or payment fee', unit: 'pct', max: 40, hint: 'App Store takes 15 or 30. Stripe is about 3 in the US.' },
];

export const MORE: { title: string; fields: Field[] }[] = [
  { title: 'First payment', fields: [
    { key: 'mOff', label: 'First month discount', unit: 'pct', max: 100, hint: '100 is a free month.' },
    { key: 'yOff', label: 'First year discount', unit: 'pct', max: 100 },
    { key: 'extra', label: 'Extra sold on day 1, average per customer', unit: 'money', max: 100 },
  ] },
  { title: 'Weekly plan', fields: [
    { key: 'wShare', label: 'Buyers who take the week', unit: 'pct', max: 100 },
    { key: 'w', label: 'Price per week', unit: 'money', max: 50 },
    { key: 'wOff', label: 'First week discount', unit: 'pct', max: 100 },
    { key: 'wChurn', label: 'Weekly buyers who leave each week', unit: 'pct', max: 90 },
  ] },
  { title: 'What eats the money', fields: [
    { key: 'refund', label: 'Refunds', unit: 'pct', max: 30 },
    { key: 'feeFix', label: 'Fixed fee per payment', unit: 'money', max: 1, step: 0.05, hint: 'Stripe in the US adds $0.30.' },
    { key: 'serve', label: 'Cost to serve 1 customer a month', unit: 'money', max: 50, step: 0.5, hint: 'Servers, AI tokens, support.' },
    { key: 'free', label: 'Customers who come without ads', unit: 'pct', max: 95 },
  ] },
];

export const BANK: Field[] = [
  { key: 'ads', label: 'Ads per month', unit: 'money', max: 100000, step: 500 },
  { key: 'adMonths', label: 'Months you run ads', unit: 'months', max: 24 },
  { key: 'fixed', label: 'Team, tools and rent per month', unit: 'money', max: 100000, step: 500 },
  { key: 'delay', label: 'Months the store holds your money', unit: 'months', max: 3 },
];

/** Round numbers I made up, only to have something on the screen. They are not benchmarks. */
export const EXAMPLES: { name: string; i: Partial<Inputs> }[] = [
  { name: 'Mobile app', i: { m: 10, y: 50, yShare: 50, cost: 35, churn: 25, renew: 45, fee: 15, refund: 3, delay: 1 } },
  { name: 'SaaS', i: { m: 49, y: 468, yShare: 25, cost: 260, churn: 5, renew: 80, fee: 3, feeFix: 0.3, serve: 5, ads: 10000, fixed: 8000 } },
  { name: 'AI tool', i: { m: 20, y: 144, yShare: 20, cost: 55, churn: 30, renew: 40, fee: 3, feeFix: 0.3, serve: 6, fixed: 3000 } },
  { name: 'Newsletter', i: { m: 10, y: 100, yShare: 40, cost: 40, churn: 8, renew: 65, fee: 13, free: 50, ads: 1000 } },
];
export const example = (n: number): Inputs => ({ ...DEFAULTS, ...EXAMPLES[n].i });

/** Only what differs from the defaults goes to the link, so it stays short. */
export function toHash({ cur, i }: Napkin): string {
  const q = new URLSearchParams();
  if (cur !== '$') q.set('cur', cur);
  for (const k of Object.keys(DEFAULTS) as Key[]) if (i[k] !== DEFAULTS[k]) q.set(k, String(i[k]));
  return '#' + (q.toString() || 'v=3');
}

/** Reads a link. Anything that is not a sane number is ignored. */
export function fromHash(hash: string): Napkin | null {
  if (!hash.includes('=')) return null;
  const q = new URLSearchParams(hash.replace(/^#/, ''));
  const i = { ...DEFAULTS };
  for (const k of Object.keys(DEFAULTS) as Key[]) {
    const raw = q.get(k);
    const n = Number(raw);
    if (raw && Number.isFinite(n) && n >= 0 && n <= 1e7) i[k] = clean(k, n);
  }
  const cur = q.get('cur') ?? '$';
  return { cur: (CURRENCIES as readonly string[]).includes(cur) ? cur : '$', i };
}

const LIMIT: Partial<Record<Key, number>> = Object.fromEntries(
  [...SHORT, ...BANK, ...MORE.flatMap((g) => g.fields)].filter((f) => f.unit !== 'money').map((f) => [f.key, f.max === 24 || f.max === 3 ? f.max : 100]),
);
export function clean(k: Key, n: number): number {
  const v = Math.min(Math.max(n || 0, 0), LIMIT[k] ?? 1e7);
  return k === 'adMonths' ? Math.max(1, Math.round(v)) : k === 'delay' ? Math.round(v) : v;
}

export function money(n: number, cur: string, exact = false): string {
  const a = Math.abs(n);
  const digits = exact && a < 1000 && Math.abs(a - Math.round(a)) > 0.004 ? 2 : 0;
  const s = a.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
  return (n < 0 && Number(a.toFixed(digits)) > 0 ? '−' : '') + cur + s;
}
export const months = (n: number) => `${n} month${n === 1 ? '' : 's'}`;
export const round1 = (n: number) => String(Math.round(n * 10) / 10);

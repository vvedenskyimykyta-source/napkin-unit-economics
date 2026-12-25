/**
 * The whole maths of the calculator, in one place.
 *
 * Time: a customer pays the first time on day 1, which is t = 0. "After t months" counts every
 * payment from t = 0 to t, both included. One calendar year is t = 0..11.
 * Everything is per customer, and "customer" always means a person who has paid.
 */
export const WEEK = 7 / 30.4375; // one week, in months
export const HORIZON = 36; // months. Further than 3 years is fortune telling.

export const DEFAULTS = {
  // the short list
  m: 15, y: 60, yShare: 40, cost: 45, churn: 20, renew: 50, fee: 15,
  // more numbers
  mOff: 0, yOff: 0,
  w: 0, wOff: 0, wShare: 0, wChurn: 0,
  free: 0, feeFix: 0, refund: 0, serve: 0, extra: 0,
  // the bank account
  ads: 5000, adMonths: 24, fixed: 0, delay: 0,
};
export type Inputs = typeof DEFAULTS;
export type Key = keyof Inputs;

const pct = (n: number) => Math.min(Math.max(n, 0), 100) / 100;

/** What is left of one payment after refunds, the percent fee and the fixed fee. */
export function keep(price: number, i: Inputs): number {
  if (price <= 0) return 0;
  return price * (1 - pct(i.refund)) * (1 - pct(i.fee)) - i.feeFix;
}

/** Share of customers on each plan. Monthly takes what yearly and weekly leave. */
export function mix(i: Inputs) {
  const y = pct(i.yShare);
  const w = Math.min(pct(i.wShare), 1 - y);
  return { y, w, m: 1 - y - w };
}

/**
 * What an average customer brings in month t, after fees and the cost to serve.
 * Monthly and yearly payments land at the start of the month. Weekly ones are spread inside it, so
 * the caller says what it wants: the whole month t (bank account), or everything since the last
 * check up to the moment t (payback, where t = 0 is the first payment only).
 */
export function moneyIn(t: number, i: Inputs, upToMoment = false): number {
  const { got, serve } = month(t, i, upToMoment);
  return got - serve;
}

/** Payments and the cost to serve apart, because a store can hold the payments and nobody holds the bills. */
function month(t: number, i: Inputs, upToMoment = false) {
  const s = mix(i);
  const first = (price: number, off: number) => keep(price * (1 - pct(off)), i);
  let got = t === 0 ? keep(i.extra, i) : 0;

  const stayM = (1 - pct(i.churn)) ** t;
  got += s.m * stayM * (t === 0 ? first(i.m, i.mOff) : keep(i.m, i));

  const stayY = pct(i.renew) ** Math.floor(t / 12);
  if (t % 12 === 0) got += s.y * stayY * (t === 0 ? first(i.y, i.yOff) : keep(i.y, i));

  let stayW = 0;
  if (s.w > 0) {
    const weeksBy = (month: number) => (upToMoment ? Math.floor(month / WEEK + 1e-9) + 1 : Math.ceil(month / WEEK - 1e-9));
    const from = upToMoment ? (t === 0 ? 0 : weeksBy(t - 1)) : weeksBy(t);
    const to = upToMoment ? weeksBy(t) : weeksBy(t + 1);
    for (let k = from; k < to; k++) {
      const alive = (1 - pct(i.wChurn)) ** k;
      stayW += alive / (to - from);
      got += s.w * alive * (k === 0 ? first(i.w, i.wOff) : keep(i.w, i));
    }
  }
  return { got, serve: i.serve * (s.m * stayM + s.y * stayY + s.w * stayW) };
}

/** Running total per customer: total[t] is the money you have after t months. */
export function running(i: Inputs, months = HORIZON): number[] {
  const out: number[] = [];
  let sum = 0;
  for (let t = 0; t <= months; t++) out.push((sum += moneyIn(t, i, true)));
  return out;
}

/** Everything 1 customer brings in the first n whole months. 12 is the first year, before the first renewal. */
export function brings(i: Inputs, months: number): number {
  let sum = 0;
  for (let t = 0; t < months; t++) sum += moneyIn(t, i);
  return sum;
}

/** Cost of a customer when some of them come for free. */
export const blended = (i: Inputs) => i.cost * (1 - pct(i.free));

/** Months until the customer has paid you back, or null when it does not happen in 3 years. */
export function payback(i: Inputs): number | null {
  const cost = blended(i);
  const t = running(i).findIndex((sum) => sum >= cost - 1e-9);
  return t < 0 ? null : t;
}

export interface Cash {
  /** Money on the account at the end of each month, starting from 0. */
  line: number[];
  /** The deepest point, as a positive number. */
  need: number;
  needMonth: number;
  /** First month when the account is back at 0 for good, or null. */
  back: number | null;
  /** The account is still going down when the 2 years end, so `need` is not the bottom. */
  falling: boolean;
  newCustomers: number;
}

/** Your bank account when you start from 0 and spend the same on ads every month. */
export function cash(i: Inputs, months = 24): Cash {
  const cost = blended(i);
  const newCustomers = cost > 0 ? i.ads / cost : 0;
  const ads = newCustomers > 0 ? i.ads : 0; // a customer for $0 means there are no ads
  const per = Array.from({ length: months }, (_, t) => month(t, i));
  const line: number[] = [];
  let sum = 0;
  for (let t = 0; t < months; t++) {
    sum -= i.fixed + (t < i.adMonths ? ads : 0);
    // customers who joined in month j are t - j months old. The store pays you `delay` months later, servers want money now
    for (let j = 0; j < i.adMonths && j <= t; j++) {
      sum -= newCustomers * per[t - j].serve;
      if (j <= t - i.delay) sum += newCustomers * per[t - i.delay - j].got;
    }
    line.push(sum);
  }
  const min = Math.min(0, ...line);
  const needMonth = min < 0 ? line.indexOf(min) + 1 : 0;
  let back: number | null = null;
  for (let t = months - 1; t >= 0 && line[t] >= 0; t--) back = t + 1;
  return { line, need: -min, needMonth, back: min < 0 ? back : 1, falling: min < 0 && needMonth === months, newCustomers };
}

/** The highest number in [lo, hi] for which `ok` holds, when it holds below some point. */
function highest(lo: number, hi: number, ok: (n: number) => boolean): number | null {
  if (!ok(lo)) return null;
  if (ok(hi)) return hi;
  for (let k = 0; k < 40; k++) {
    const mid = (lo + hi) / 2;
    if (ok(mid)) lo = mid; else hi = mid;
  }
  return lo;
}

export interface Targets {
  /** The most you can pay for a customer. */
  cost: number;
  /** The highest monthly churn, 'any' when churn does not decide it, 'none' when even 0% does not help. */
  churn: number | 'any' | 'none';
  /** What to multiply all prices by. Below 1 means there is room. Null when no price helps. */
  price: number | null;
}

/** What has to be true to get the money back in `months`. Each answer changes 1 number and keeps the rest. */
export function targets(i: Inputs, months: number): Targets {
  const cost = blended(i);
  // the best moment inside the goal, the same way payback looks for it. A cost to serve can eat the money later
  const most = (over: Partial<Inputs>) => Math.max(...running({ ...i, ...over }, months));
  const ok = (over: Partial<Inputs>) => most(over) >= cost - 1e-9;
  const share = 1 - pct(i.free);
  const churn = mix(i).m === 0 ? (ok({}) ? 'any' : 'none') : highest(0, 100, (c) => ok({ churn: c }));
  const scaled = (k: number) => ok({ m: i.m * k, y: i.y * k, w: i.w * k });
  const worse = highest(-100, 0, (k) => scaled(-k)); // the smallest multiplier, found from above
  return {
    cost: share > 0 ? Math.max(0, most({}) / share) : Infinity,
    churn: churn === null ? 'none' : churn === 100 ? 'any' : churn,
    price: worse === null ? null : -worse,
  };
}

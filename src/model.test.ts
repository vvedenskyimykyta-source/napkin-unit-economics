import { describe, expect, it } from 'vitest';
import { brings, DEFAULTS, blended, cash, keep, moneyIn, payback, running, targets, type Inputs } from './model';

/** Everything at 0, so a test names only the numbers it needs. */
const zero = Object.fromEntries(Object.keys(DEFAULTS).map((k) => [k, 0])) as Inputs;
const make = (over: Partial<Inputs>): Inputs => ({ ...zero, adMonths: 24, ...over });

describe('money per customer', () => {
  it('adds up monthly payments of people who stay', () => {
    // 10 + 5 + 2.5
    expect(running(make({ m: 10, churn: 50 }), 2)).toEqual([10, 15, 17.5]);
  });

  it('charges a yearly plan once a year and applies renewal', () => {
    const r = running(make({ y: 100, yShare: 100, renew: 60 }), 24);
    expect([r[0], r[11], r[12], r[24]]).toEqual([100, 100, 160, 196]);
  });

  it('puts 52 weekly payments in a year', () => {
    const i = make({ w: 1, wShare: 100 });
    expect(running(i, 12)[0]).toBe(1); // day 1 is 1 payment, not a whole month of them
    expect(running(i, 12)[12]).toBe(53); // weeks 0 to 52
    expect(cash({ ...i, cost: 1, ads: 1, adMonths: 1 }, 12).line[11]).toBe(52); // 53 payments minus $1 of ads
  });

  it('applies the first payment discount only once', () => {
    expect(running(make({ m: 30, mOff: 50 }), 1)).toEqual([15, 45]);
    expect(running(make({ m: 30, mOff: 100 }), 1)).toEqual([0, 30]); // a free month
  });

  it('takes refunds, the percent fee and the fixed fee from every payment', () => {
    expect(keep(100, make({ fee: 30, refund: 10, feeFix: 0.3 }))).toBeCloseTo(62.7);
    expect(keep(0, make({ feeFix: 0.3 }))).toBe(0); // no payment, no fee
  });

  it('charges the cost to serve only for people who are still here', () => {
    expect(moneyIn(1, make({ m: 10, churn: 50, serve: 2 }))).toBeCloseTo(4);
    expect(moneyIn(5, make({ y: 100, yShare: 100, renew: 0, serve: 2 }))).toBeCloseTo(-2); // paid for the year
    expect(moneyIn(13, make({ y: 100, yShare: 100, renew: 0, serve: 2 }))).toBeCloseTo(0);
  });

  it('gives monthly what yearly and weekly leave', () => {
    expect(moneyIn(0, make({ m: 10, y: 100, w: 5, yShare: 40, wShare: 20 }), true)).toBeCloseTo(4 + 40 + 1);
  });
});

describe('payback', () => {
  it('counts months after the first payment', () => {
    expect(payback(make({ m: 10, cost: 10 }))).toBe(0); // day 1
    expect(payback(make({ m: 10, cost: 11 }))).toBe(1);
    expect(payback(make({ m: 10, cost: 50 }))).toBe(4);
  });

  it('is null when people leave faster than they pay', () => {
    expect(payback(make({ m: 10, churn: 50, cost: 21 }))).toBeNull(); // the sum never passes 20
  });

  it('counts free customers in the cost', () => {
    expect(blended(make({ cost: 40, free: 25 }))).toBe(30);
  });
});

describe('bank account', () => {
  it('finds the deepest point and the month it comes back', () => {
    // 10 new customers a month at $30 each, they pay $10 a month and never leave
    const c = cash(make({ m: 10, cost: 30, ads: 300 }));
    expect(c.newCustomers).toBe(10);
    expect(c.line.slice(0, 6)).toEqual([-200, -300, -300, -200, 0, 300]);
    expect([c.need, c.needMonth, c.back]).toEqual([300, 2, 5]);
  });

  it('stops spending when the ads stop', () => {
    const c = cash(make({ m: 10, cost: 30, ads: 300, adMonths: 1 }));
    expect(c.line.slice(0, 4)).toEqual([-200, -100, 0, 100]);
  });

  it('needs more money when the store pays later', () => {
    const now = cash(make({ m: 10, cost: 30, ads: 300 }));
    const later = cash(make({ m: 10, cost: 30, ads: 300, delay: 1 }));
    expect(later.line[0]).toBe(-300);
    expect(later.need).toBeGreaterThan(now.need);
  });

  it('agrees with payback: 1 group of customers comes back in the same month', () => {
    const i = make({ m: 30, mOff: 50, y: 89, yOff: 50, yShare: 60, churn: 30, renew: 55, fee: 30, cost: 41, ads: 4100, adMonths: 1 });
    const back = cash(i).back!;
    expect(back - 1).toBe(payback(i));
  });

  it('pays for servers now even when the store pays later', () => {
    // 10 customers in month 1, $4 to serve each, the first $10 comes a month later
    const c = cash(make({ m: 10, cost: 30, ads: 300, adMonths: 1, serve: 4, delay: 1 }));
    expect(c.line.slice(0, 3)).toEqual([-340, -280, -220]);
  });

  it('says when the account is still falling and there is no bottom yet', () => {
    expect(cash(make({ m: 10, cost: 30, ads: 300, churn: 40, fixed: 1000 })).falling).toBe(true);
    expect(cash(make({ m: 10, cost: 30, ads: 300 })).falling).toBe(false);
  });

  it('does not come back when fixed costs eat everything', () => {
    expect(cash(make({ m: 10, cost: 30, ads: 300, churn: 40, fixed: 1000 })).back).toBeNull();
  });
});

describe('what a customer brings', () => {
  it('counts 12 payments in a year and 3 yearly ones in 3 years', () => {
    expect(brings(make({ m: 10 }), 12)).toBeCloseTo(120);
    expect(brings(make({ y: 100, yShare: 100, renew: 50 }), 36)).toBeCloseTo(175);
  });
  it('gets close to price divided by churn when there are no fees and churn is high', () => {
    expect(brings(make({ m: 10, churn: 25 }), 36)).toBeCloseTo(40, 1);
  });
  it('counts all 52 weeks of a weekly plan', () => {
    expect(brings(make({ m: 0, w: 1, wShare: 100 }), 12)).toBeCloseTo(53, 0);
  });
});

describe('what has to be true', () => {
  const i = make({ m: 30, y: 89, yShare: 30, churn: 20, renew: 50, fee: 15, cost: 60 });

  it('gives a cost that pays back exactly on time', () => {
    const t = targets(i, 6);
    expect(payback({ ...i, cost: t.cost })).toBeLessThanOrEqual(6);
    expect(payback({ ...i, cost: t.cost * 1.01 })! > 6).toBe(true);
  });

  it('gives a churn on the edge', () => {
    const hard = { ...i, cost: 110 };
    const { churn } = targets(hard, 6);
    expect(typeof churn).toBe('number');
    expect(payback({ ...hard, churn: (churn as number) - 0.01 })).toBeLessThanOrEqual(6);
    const worse = payback({ ...hard, churn: (churn as number) + 0.1 });
    expect(worse === null || worse > 6).toBe(true);
  });

  it('agrees with payback when the cost to serve eats the money later', () => {
    const early = make({ m: 0, y: 60, yShare: 100, cost: 50, serve: 4 }); // $56 on day 1, then minus $4 a month
    expect(payback(early)).toBe(0);
    expect(targets(early, 6).cost).toBeCloseTo(56);
  });

  it('says so when churn does not decide anything', () => {
    expect(targets({ ...i, cost: 5 }, 6).churn).toBe('any');
    expect(targets({ ...i, cost: 5000 }, 6).churn).toBe('none');
  });

  it('gives the lowest prices that still work', () => {
    const { price } = targets(i, 6);
    const scaled = { ...i, m: i.m * price!, y: i.y * price! };
    expect(running(scaled, 6)[6]).toBeCloseTo(60, 3);
  });
});

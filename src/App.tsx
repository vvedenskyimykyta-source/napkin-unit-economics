import { useEffect, useMemo, useState } from 'react';
import { Footer, Logo } from './brand/Brand';
import { NumberField, Pills, type SetField } from './Controls';
import { HORIZON, blended, brings, cash, payback, running, targets, type Inputs } from './model';
import { drawPicture } from './picture';
import { BANK, CURRENCIES, EXAMPLES, MORE, SHORT, example, fromHash, money, months, round1, toHash, type Napkin } from './state';
import { verdict } from './words';

const REPO = 'napkin-unit-economics';
/** The private preview can not keep links or save files, so it hides those buttons. */
const PREVIEW = import.meta.env.MODE === 'preview';

type Pin = Napkin & { id: number };
interface Saved { now: Napkin; pins: Pin[] }

function load(): Saved {
  const start: Saved = { now: { cur: '$', i: example(0) }, pins: [] };
  try {
    const old = JSON.parse(localStorage.getItem('napkin3') ?? 'null') as Saved | null;
    if (old?.now?.i) Object.assign(start, { now: { cur: old.now.cur, i: { ...example(0), ...old.now.i } }, pins: old.pins ?? [] });
  } catch { /* private mode, start fresh */ }
  const shared = fromHash(location.hash);
  if (shared) {
    start.now = shared;
    history.replaceState(null, '', location.pathname);
  }
  return start;
}

const niceStep = (n: number) => {
  const p = 10 ** Math.floor(Math.log10(Math.max(n, 1e-6)));
  return [1, 2, 5, 10].map((k) => k * p).find((k) => k >= n)!;
};

export function App() {
  const [{ now, pins }, setSaved] = useState(load);
  const { cur, i } = now;
  const [at, setAt] = useState<number | null>(null);
  const [said, setSaid] = useState('');
  const [seen, setSeen] = useState(true); // is the big answer on the screen

  useEffect(() => {
    const eye = new IntersectionObserver(([e]) => setSeen(e.isIntersecting));
    eye.observe(document.querySelector('.answer strong')!);
    return () => eye.disconnect();
  }, []);

  useEffect(() => { try { localStorage.setItem('napkin3', JSON.stringify({ now, pins })); } catch { /* fine */ } }, [now, pins]);
  useEffect(() => { if (said) { const t = setTimeout(() => setSaid(''), 2500); return () => clearTimeout(t); } }, [said]);

  const setNow = (n: Napkin) => { setAt(null); setSaved((s) => ({ ...s, now: n })); };
  const setI = (next: Inputs) => setNow({ cur, i: next });
  const set: SetField = (key, value) => {
    const next = { ...i, [key]: value };
    if (key === 'yShare') next.wShare = Math.min(next.wShare, 100 - value);
    if (key === 'wShare') next.yShare = Math.min(next.yShare, 100 - value);
    setI(next);
  };

  const cost = blended(i);
  const total = useMemo(() => running(i), [i]);
  const pb = payback(i);
  const v = verdict(pb, money(cost, cur, true));
  const span = pb === null || pb > 24 ? HORIZON : pb > 12 ? 24 : 12;
  const month = Math.min(at ?? pb ?? 12, span);
  const coin = niceStep(Math.max(cost, ...total.slice(0, span + 1)) / 24);
  const field = (f: (typeof SHORT)[number]) => <NumberField key={f.key} f={f} cur={cur} i={i} set={set} />;

  const copy = async (text: string, ok: string) => {
    try { await navigator.clipboard.writeText(text); setSaid(ok); } catch { setSaid('The browser did not let me copy.'); }
  };
  const summary = () => [
    `A customer pays back: ${v.short.toLowerCase()}`,
    `Cost of 1 paying customer: ${money(cost, cur, true)}`,
    `Money from 1 customer in the first year: ${money(brings(i, 12), cur, true)}`,
    `In 3 years: ${money(brings(i, HORIZON), cur, true)}${cost > 0 ? `, ${(brings(i, HORIZON) / cost).toFixed(1)} times the cost (LTV to CAC)` : ''}`,
    `Money needed to spend ${money(i.ads, cur)} a month on ads: ${money(cash(i).need, cur)}`,
    `Counted for: ${money(i.m, cur, true)} a month, ${money(i.y, cur, true)} a year, ${i.yShare}% take the year, ${i.churn}% leave each month, ${i.renew}% renew the year, ${i.fee}% fee`,
  ].join('\n');
  const save = async () => {
    try {
      const url = URL.createObjectURL(await drawPicture({ short: v.short, cost: money(cost, cur, true), got: money(total[month], cur, true), gotLabel: `you get by month ${month}`, pay: cost / coin, get: total[month] / coin }));
      Object.assign(document.createElement('a'), { href: url, download: 'payback.png' }).click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch { setSaid('The picture did not work out.'); }
  };

  return (
    <>
      <header className="hero">
        <div className="wrap">
          <nav className="nav"><Logo /><div><a href="#math">The maths</a><a className="hide-s" href={`https://github.com/vvedenskyimykyta-source/${REPO}`}>GitHub</a></div></nav>
          <div className="top">
            <div className="ask">
              <h1>When does a customer pay you back?</h1>
              <p className="lead">7 numbers from your subscription. A guess is fine to start, you will see fast which one hurts.</p>
            </div>
            <Stage {...{ cur, cost, total, pb, v, span, month, coin }} onMonth={setAt} />
            <form className="card form" onSubmit={(e) => e.preventDefault()}>
              <div className="ex">
                <Pills label="Examples" value={null} options={EXAMPLES.map((e, n) => ({ value: n, name: e.name }))} onPick={(n) => setI(example(n))} />
                <label className="sr" htmlFor="cur">Currency</label>
                <select id="cur" value={cur} onChange={(e) => setNow({ cur: e.target.value, i })}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select>
              </div>
              <p className="note">The examples are round numbers I made up. Put yours over them.</p>
              <div className="fields">{SHORT.map(field)}</div>
              <details>
                <summary>More numbers</summary>
                {MORE.map((g) => <fieldset key={g.title}><legend>{g.title}</legend><div className="fields">{g.fields.map(field)}</div></fieldset>)}
              </details>
            </form>
          </div>
        </div>
      </header>

      <main>
        <Months {...{ cur, cost, total, pb, span, i }} />
        <Bank i={i} cur={cur}><div className="fields">{BANK.map(field)}</div></Bank>
        <WhatIf i={i} onPick={setI} cur={cur} />
        <Targets i={i} cur={cur} />
        <Compare pins={pins} now={now} onPin={() => setSaved((s) => ({ ...s, pins: [...s.pins, { ...s.now, id: Date.now() }].slice(-3) }))}
          onDrop={(id) => setSaved((s) => ({ ...s, pins: s.pins.filter((p) => p.id !== id) }))} onOpen={(p) => setNow({ cur: p.cur, i: p.i })}>
          <button type="button" className="btn w" onClick={() => copy(summary(), 'Copied.')}>Copy as text</button>
          {!PREVIEW && <button type="button" className="btn w" onClick={() => copy(location.origin + location.pathname + toHash(now), 'Link copied. It opens with these numbers.')}>Copy a link</button>}
          {!PREVIEW && <button type="button" className="btn w" onClick={save}>Save a picture</button>}
          <span role="status" className="said">{said}</span>
        </Compare>
        <Maths />
      </main>
      <div className={seen ? 'bar off' : 'bar'} aria-hidden="true"><span>Pays back</span><b>{v.short.toLowerCase()}</b></div>
      <Footer repo={REPO}>I made it for myself, to stop building the same spreadsheet. Your numbers stay in your browser.</Footer>
    </>
  );
}

interface StageProps { cur: string; cost: number; total: number[]; pb: number | null; v: ReturnType<typeof verdict>; span: number; month: number; coin: number; onMonth: (n: number) => void }

function Stage({ cur, cost, total, pb, v, span, month, coin, onMonth }: StageProps) {
  const got = total[month];
  const done = got >= cost - 1e-9;
  const stack = (n: number) => <div className="stack" style={{ '--n': Math.min(Math.max(n, 0), 25), opacity: n > 0.02 ? 1 : 0 } as React.CSSProperties} />;
  return (
    <div className="stage">
      <div className="answer" aria-live="polite">
        <strong className={v.short.length > 14 ? 'big long' : 'big'}>{v.short}</strong>
        <p>{v.long}</p>
      </div>
      <div className="coins" aria-hidden="true"><div>{stack(cost / coin)}</div><div>{stack(got / coin)}</div></div>
      <div className="desk">
        <div className="sums">
          <p><b>{money(cost, cur, true)}</b>you pay for 1 customer</p>
          <p className={done ? 'ok' : ''}><b>{money(got, cur, true)}</b>{month === 0 ? 'you get on day 1' : `you get in ${months(month)}`}</p>
        </div>
        <label className="time">
          <span>Move the time</span>
          <input type="range" min={0} max={span} value={month} aria-valuetext={month === 0 ? 'Day 1' : `After ${months(month)}`}
            style={{ '--p': `${(month / span) * 100}%`, '--m': pb === null ? -9 : pb / span } as React.CSSProperties} onChange={(e) => onMonth(Number(e.target.value))} />
          <span className="ends"><i>Day 1</i><i>{months(span)}</i></span>
        </label>
        <p className="note">1 coin is {money(coin, cur, true)}. After fees and refunds.</p>
      </div>
    </div>
  );
}

function Months({ cur, cost, total, pb, span, i }: { cur: string; cost: number; total: number[]; pb: number | null; span: number; i: Inputs }) {
  const [pick, setPick] = useState<number | null>(null);
  const shown = total.slice(0, span + 1);
  const top = Math.max(cost, ...shown) * 1.06 || 1;
  const m = pick === null || pick > span ? pb ?? span : pick;
  const year = brings(i, 12);
  const life = brings(i, HORIZON);
  return (
    <section>
      <div className="wrap">
        <h2>{pb === null ? '3 years are not enough to pay for the ads' : pb === 0 ? 'Paid on day 1, the rest is yours' : `${months(pb)} in the hole, then it is yours`}</h2>
        <div className="bars" style={{ '--c': `${(cost / top) * 100}%` } as React.CSSProperties}>
          <p className="line"><span>{money(cost, cur, true)} for ads</span></p>
          {shown.map((sum, t) => (
            <button key={t} type="button" className={(sum >= cost - 1e-9 ? 'up' : '') + (t === m ? ' on' : '')} onClick={() => setPick(t)} onPointerEnter={(e) => e.pointerType === 'mouse' && setPick(t)}
              aria-label={`${t === 0 ? 'Day 1' : `After ${months(t)}`}: ${money(sum, cur, true)}`}><i style={{ height: `${Math.max(0, (sum / top) * 100)}%` }} /></button>
          ))}
        </div>
        <div className="axis" aria-hidden="true"><span>Day 1</span><span>{months(span)}</span></div>
        <div className="facts">
          <p><b className="big">{money(total[m], cur, true)}</b>{m === 0 ? 'on day 1' : `from 1 customer after ${months(m)}`}</p>
          <p><b className="big">{money(year, cur, true)}</b>in the first year{cost > 0 && `, ${(year / cost).toFixed(1)}× the ads`}</p>
          <p><b className="big">{money(life, cur, true)}</b>in 3 years{cost > 0 && `, ${(life / cost).toFixed(1)}× the ads. In a deck this is LTV to CAC, and many people want to see 3`}</p>
        </div>
      </div>
    </section>
  );
}

function Bank({ i, cur, children }: { i: Inputs; cur: string; children: React.ReactNode }) {
  const c = useMemo(() => cash(i), [i]);
  const [pick, setPick] = useState<number | null>(null);
  const hi = Math.max(0, ...c.line);
  const lo = Math.min(0, ...c.line);
  const range = hi - lo || 1;
  const m = pick ?? Math.max(0, c.needMonth - 1);
  return (
    <section className="bank">
      <div className="wrap">
        <h2>{c.need > 0 ? <>You need {c.falling ? 'more than ' : ''}{money(c.need, cur)} in the bank</> : 'You do not need money in the bank'}</h2>
        <p className="lead">
          {c.need <= 0 ? 'Customers pay before the ads bill gets big.'
            : c.falling ? 'After 2 years the account is still going down, so there is no bottom to show you. More customers will not fix it, the price, the churn or the costs will.'
            : c.back === null ? `Month ${c.needMonth} is the lowest point, and in 2 years the account does not get back to 0. Payback for 1 customer and money in the bank are 2 different stories.`
            : `Month ${c.needMonth} is the lowest point. The account is back above 0 in month ${c.back}.`}
        </p>
        <div className="two">
          <div>
            <div className="cash" style={{ '--z': `${(hi / range) * 100}%` } as React.CSSProperties}>
              {c.line.map((v, t) => (
                <button key={t} type="button" className={(v < 0 ? 'neg' : '') + (t === m ? ' on' : '')} onClick={() => setPick(t)} onPointerEnter={(e) => e.pointerType === 'mouse' && setPick(t)} aria-label={`Month ${t + 1}: ${money(v, cur)}`}>
                  <i style={v < 0 ? { top: 'var(--z)', height: `${(-v / range) * 100}%` } : { bottom: 'calc(100% - var(--z))', height: `${(v / range) * 100}%` }} />
                </button>
              ))}
            </div>
            <div className="axis" aria-hidden="true"><span>Month 1</span><span>Month {c.line.length}</span></div>
            <p className="read"><b>Month {m + 1}: {money(c.line[m], cur)}</b> with {Math.round(c.newCustomers).toLocaleString('en-US')} new customers a month</p>
          </div>
          <div className="card">{children}</div>
        </div>
      </div>
    </section>
  );
}

const STEPS = [0.5, 0.75, 1, 1.25, 1.5];

function WhatIf({ i, cur, onPick }: { i: Inputs; cur: string; onPick: (i: Inputs) => void }) {
  const [by, setBy] = useState<'churn' | 'price'>('churn');
  const cents = (n: number) => Math.round(n * 100) / 100;
  const side = (k: number): Partial<Inputs> => (by === 'churn' ? { churn: Math.min(100, cents(i.churn * k)) } : { m: cents(i.m * k), y: cents(i.y * k), w: cents(i.w * k) });
  const costs = STEPS.map((k) => cents(i.cost * k));
  return (
    <section className="what">
      <div className="wrap">
        <h2>What if it goes better, or worse</h2>
        <p className="lead">Months until the money is back. Press a cell to try it.</p>
        <Pills label="Compare the cost with" value={by} options={[{ value: 'churn', name: 'Cost and churn' }, { value: 'price', name: 'Cost and prices' }]} onPick={setBy} />
        <table>
          <caption className="sr">Months to payback for different costs and {by === 'churn' ? 'churn' : 'prices'}</caption>
          <thead><tr><td /><th colSpan={5} scope="colgroup">Cost of 1 customer</th></tr><tr><td />{costs.map((c, n) => <th key={n} scope="col">{money(c, cur, c < 20)}</th>)}</tr></thead>
          <tbody>
            {STEPS.map((k) => (
              <tr key={k}>
                <th scope="row">{by === 'churn' ? <>{round1(side(k).churn!)}% <small>leave</small></> : <>{k === 1 ? 'Prices now' : `${k > 1 ? '+' : '−'}${Math.abs(k * 100 - 100)}%`}</>}</th>
                {costs.map((c, n) => {
                  const next = { ...i, ...side(k), cost: c };
                  const p = payback(next);
                  const tone = p === null ? 'no' : p === 0 ? 't0' : p <= 3 ? 't1' : p <= 6 ? 't2' : p <= 12 ? 't3' : 't4';
                  return <td key={n}><button type="button" className={`${tone}${k === 1 && n === 2 ? ' me' : ''}`} onClick={() => onPick(next)} aria-label={p === null ? 'More than 3 years, try it' : `${months(p)}, try it`}>{p === null ? '3 y+' : p === 0 ? 'day 1' : p}</button></td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** A limit is rounded down, or the page would promise more than the numbers allow. */
const down = (n: number, k: number) => Math.floor(n * k + 1e-6) / k;

function Targets({ i, cur }: { i: Inputs; cur: string }) {
  const [goal, setGoal] = useState(3);
  const t = useMemo(() => targets(i, goal), [i, goal]);
  const p = t.price;
  return (
    <section className="goal">
      <div className="wrap">
        <h2>What has to be true</h2>
        <div className="lead goalrow">I want my money back in <Pills label="Months" value={goal} options={[1, 3, 6, 12].map((n) => ({ value: n, name: months(n) }))} onPick={setGoal} /></div>
        <div className="facts">
          <p><b className="big">{t.cost === Infinity ? 'Anything' : money(down(t.cost, t.cost < 20 ? 100 : 1), cur, true)}</b>is the most you can pay for 1 customer. Now it is {money(i.cost, cur, true)}.</p>
          <p><b className="big">{typeof t.churn === 'number' ? `${down(t.churn, 10)}%` : t.churn === 'any' ? 'Any' : 'No way'}</b>{typeof t.churn === 'number' ? `can leave each month, not more. Now it is ${i.churn}%.` : t.churn === 'any' ? 'churn is fine for this goal. The first payments do the job.' : 'churn alone can not fix it, even if nobody leaves.'}</p>
          <p><b className="big">{p === null ? 'No price' : p > 1 ? `+${Math.ceil((p - 1) * 100 - 1e-6)}%` : `−${down((1 - p) * 100, 1)}%`}</b>{p === null ? 'fixes it.' : p > 1 ? `to all prices would do it. ${i.yShare < 100 && i.m > 0 ? `The month becomes ${money(Math.ceil(i.m * p - 1e-6), cur)}` : `The year becomes ${money(Math.ceil(i.y * p - 1e-6), cur)}`}.` : 'is how far prices can drop and still make it.'}</p>
        </div>
        <p className="note">Each answer changes 1 number and leaves the rest as they are. In life they move together, a higher price usually costs you some buyers.</p>
      </div>
    </section>
  );
}

function Compare({ pins, now, onPin, onDrop, onOpen, children }: { pins: Pin[]; now: Napkin; onPin: () => void; onDrop: (id: number) => void; onOpen: (p: Pin) => void; children: React.ReactNode }) {
  const col = ({ cur, i }: Napkin) => {
    const cac = blended(i);
    const c = cash(i);
    return [verdict(payback(i), '').short, money(blended(i), cur, true), money(brings(i, 12), cur, true), cac > 0 ? `${(brings(i, HORIZON) / cac).toFixed(1)}×` : 'No ads', (c.falling ? 'over ' : '') + money(c.need, cur), `${money(i.m, cur, true)} / ${money(i.y, cur, true)}`, `${i.churn}%`];
  };
  const names = ['Pays back', 'Cost of a customer', 'First year from a customer', '3 years to the cost (LTV to CAC)', 'Money in the bank', 'Month / year price', 'Leave each month'];
  const cols = [col(now), ...pins.map(col)];
  return (
    <section>
      <div className="wrap">
        <h2>Keep it and try another one</h2>
        <p className="lead">Keep up to 3 versions next to the current one. They stay in this browser.</p>
        <div className="row acts"><button type="button" className="btn" onClick={onPin}>Keep this version</button>{children}</div>
        {pins.length > 0 && (
          <div className="scroll">
            <table className="cmp">
              <thead><tr><td /><th scope="col">Now</th>{pins.map((p, n) => <th key={p.id} scope="col">Version {n + 1}<span><button type="button" onClick={() => onOpen(p)}>Open</button><button type="button" onClick={() => onDrop(p.id)}>Remove</button></span></th>)}</tr></thead>
              <tbody>{names.map((name, r) => <tr key={name}><th scope="row">{name}</th>{cols.map((c, n) => <td key={n}>{c[r]}</td>)}</tr>)}</tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

function Maths() {
  return (
    <section className="math" id="math">
      <div className="wrap">
        <h2>The maths, no magic</h2>
        <dl>
          <dt>Payback</dt><dd>I add up every payment of an average customer and stop at the month when the sum covers the ads. The first payment is day 1.</dd>
          <dt>A payment</dt><dd>Price minus refunds, minus the percent fee, minus the fixed fee. The cost to serve goes off every month while the person is still with you.</dd>
          <dt>People who leave</dt><dd>With 20% churn, 100 monthly buyers become 80, then 64, then 51. Yearly buyers pay on day 1 and decide again in month 12.</dd>
          <dt>LTV to CAC</dt><dd>Everything a customer brings in 3 years, after fees, refunds and the cost to serve, divided by the ads cost. Many calculators divide the price by churn, count it forever and forget the fees, so theirs is usually higher. People repeat that 3 is good. It says nothing about when the money comes, so look at the month first.</dd>
          <dt>Money in the bank</dt><dd>You start with 0 and buy the same number of customers every month. The lowest point of the account is what you need to have before you start.</dd>
          <dt>What it does not know</dt><dd>Churn is usually worse in month 1 and calmer later, here it is the same every month. When you spend more, a customer usually gets more expensive, here the cost stays flat. Taxes are not counted. So it is a napkin. It tells you if the idea is alive, not what to write in a report.</dd>
        </dl>
      </div>
    </section>
  );
}

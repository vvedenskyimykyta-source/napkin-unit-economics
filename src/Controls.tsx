import { useEffect, useState } from 'react';
import type { Inputs, Key } from './model';
import { clean, type Field } from './state';

export type SetField = (key: Key, value: number) => void;

/** A number you can type and a slider for playing. */
export function NumberField({ f, cur, i, set }: { f: Field; cur: string; i: Inputs; set: SetField }) {
  const value = i[f.key];
  const [text, setText] = useState(String(value));
  useEffect(() => {
    setText((t) => (Number(t.replace(',', '.')) === value ? t : String(value)));
  }, [value]);
  const id = `f-${f.key}`;
  const max = Math.max(f.max, value);
  return (
    <div className="field">
      <label htmlFor={id}>{f.label}</label>
      <span className="box">
        {f.unit === 'money' && <i>{cur}</i>}
        <input
          id={id} type="text" inputMode="decimal" autoComplete="off" value={text}
          size={Math.max(2, text.length)}
          aria-describedby={f.hint ? `${id}-h` : undefined}
          onFocus={(e) => e.target.select()}
          onBlur={() => setText(String(value))}
          onChange={(e) => {
            const t = e.target.value.replace(/[^\d.,]/g, '');
            setText(t);
            const n = Number(t.replace(',', '.'));
            if (Number.isFinite(n)) set(f.key, clean(f.key, n));
          }}
        />
        {f.unit === 'pct' && <i>%</i>}
      </span>
      <input
        type="range" min={0} max={max} step={f.step ?? 1} value={value} aria-label={f.label}
        style={{ '--p': `${(value / max) * 100}%` } as React.CSSProperties}
        onChange={(e) => set(f.key, clean(f.key, Number(e.target.value)))}
      />
      {f.hint && <small id={`${id}-h`}>{f.hint}</small>}
    </div>
  );
}

export function Pills<T extends string | number>({ label, value, options, onPick }: {
  label: string; value: T | null; options: { value: T; name: string }[]; onPick: (v: T) => void;
}) {
  return (
    <div className="pills" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onPick(o.value)}>{o.name}</button>
      ))}
    </div>
  );
}

"use client";

import { ArrowDownOutlined, ArrowUpOutlined } from "@ant-design/icons";
import type { ReactNode } from "react";
import { useMorePastEdge } from "./table-bar.js";
import { useQuarkMessages } from "./language.js";
import { useComponentStyles } from "./styles.js";

/** One flag: a kind of record worth a look, such as "Unused". The app counts its records; Quark only shows them. */
export type SummaryFlag = {
  /** The flag's key, given back by onFlagChange. */
  key: string;
  /** Its name, short: "Unused", "Over budget". */
  label: string;
  /** How many records it matches. At 0 its chip is greyed out and cannot be pressed. */
  count: number;
  /** Whether the app is filtering by it now: the chip shows pressed. */
  active?: boolean;
};

export type SummaryRowProps = {
  /** The ISO 4217 currency of every amount, such as "SGD". The row shows one currency. */
  currency: string;
  /** This period's total. */
  total: number;
  /** The previous period's total. Without it, the row shows no previous total and no change. */
  previous?: number;
  /** The first figure's label, such as "October". Default: the language's "This period". */
  currentLabel?: string;
  /** The second figure's label, such as "September". Default: the language's "Previous period". */
  previousLabel?: string;
  /** Which way the change is good: "down" (default, a cost view, a rise is bad) or "up" (a revenue view). */
  goodDirection?: "down" | "up";
  /** The number of records the totals cover. */
  count: number;
  /** The records' noun, as it follows the count: "services". The app gives it in the screen's language. */
  noun: string;
  /** The flags, in order. Omit for none. */
  flags?: SummaryFlag[];
  /** Called with a flag's key and its new state when its chip is pressed. The app filters its own records. */
  onFlagChange?: (key: string, active: boolean) => void;
  /** The row's accessible name. Default: the language's "Summary". */
  label?: string;
};

/** The change rounded to the currency's smallest shown unit, so the sign, the arrow and the tone agree with the amount. */
export function roundedChange(total: number, previous: number, currency: string): number {
  const digits = new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 2;
  const rounded = Number((total - previous).toFixed(digits));
  return rounded === 0 ? 0 : rounded;
}

/**
 * The totals above a table (TableBar, RecordTable): this period's, the previous period's, the change as an amount and
 * a percentage, and the record count, then the flags as chips with their counts. The figures are plain text, not
 * controls. The change's tone is the theme's success or danger text colour with an arrow and a sign, never colour
 * alone; `goodDirection` says which way is good. A flag chip toggles through onFlagChange: the app applies its own
 * test to its records and to TableBar's filter, and Quark holds no records. In quark.css: `q-summary`.
 */
export function SummaryRow({ currency, total, previous, currentLabel, previousLabel, goodDirection = "down", count, noun, flags = [], onFlagChange, label }: SummaryRowProps) {
  useComponentStyles();
  const words = useQuarkMessages();
  const w = words.summaryRow;
  // "negative" (ES2023, every current browser) prints -0 as 0; TypeScript's library here does not list it yet.
  const money = new Intl.NumberFormat(words.intl, { style: "currency", currency, signDisplay: "negative" as Intl.NumberFormatOptions["signDisplay"] });
  const signed = new Intl.NumberFormat(words.intl, { style: "currency", currency, signDisplay: "exceptZero" });
  const percent = new Intl.NumberFormat(words.intl, { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1, signDisplay: "always" });
  const amount = (n: number) => <span className="qr-summary__number">{Number.isFinite(n) ? money.format(n) : w.missing}</span>;
  // A total that is not a finite number has no change: no direction, no percentage, no tone.
  const finite = Number.isFinite(total) && (previous === undefined || Number.isFinite(previous));
  const change = previous === undefined || !finite ? undefined : roundedChange(total, previous, currency);
  const direction = change === undefined || change === 0 ? "none" : change > 0 ? "up" : "down";
  const favourable = direction === goodDirection;
  const tone = direction === "none" ? "" : favourable ? " qr-summary__change--good" : " qr-summary__change--bad";
  const { ref: flagRow, more } = useMorePastEdge([flags.map((f) => `${f.key}:${f.count}`).join("|")]);
  const figure = (label: string, value: ReactNode, extra = "") => (
    <div className="qr-summary__figure">
      <dt className="qr-summary__label">{label}</dt>
      <dd className={"qr-summary__value" + extra}>{value}</dd>
    </div>
  );
  return (
    <section className="qr-summary" aria-label={label ?? w.summary}>
      <dl className="qr-summary__figures">
        {figure(currentLabel ?? w.current, amount(total))}
        {previous === undefined ? null : figure(previousLabel ?? w.previous, amount(previous))}
        {previous === undefined
          ? null
          : figure(
              w.change,
              change === undefined ? (
                <span>{w.missing}</span>
              ) : direction === "none" ? (
                <span>{w.noChange}</span>
              ) : (
                <>
                  {/* The arrow and the amount never part, and no number breaks: the percentage wraps as a whole. */}
                  <span className="qr-summary__number">
                    {direction === "up" ? (
                      <ArrowUpOutlined className="qr-summary__arrow" role="img" aria-label={w.arrow(true, favourable)} />
                    ) : (
                      <ArrowDownOutlined className="qr-summary__arrow" role="img" aria-label={w.arrow(false, favourable)} />
                    )}
                    {signed.format(change)}
                  </span>
                  {previous ? (
                    <>
                      {" "}
                      <span className="qr-summary__percent">{w.percent(percent.format(change / Math.abs(previous)))}</span>
                    </>
                  ) : null}
                </>
              ),
              " qr-summary__change" + tone,
            )}
        {figure(w.count, w.records(new Intl.NumberFormat(words.intl).format(count), noun))}
      </dl>
      {flags.length ? (
        <div ref={flagRow} className="qr-summary__flags" role="group" aria-label={w.flags} data-more={more ? "" : undefined}>
          {flags.map((f) => (
            <button
              key={f.key}
              type="button"
              className="qr-flag"
              aria-pressed={f.active ? "true" : "false"}
              // A flag with no records cannot be pressed, unless it is on: then it can still be turned off.
              disabled={f.count === 0 && !f.active}
              onClick={() => onFlagChange?.(f.key, !f.active)}
            >
              <span className="qr-flag__label">{f.label}</span>
              <span className="qr-flag__count">{new Intl.NumberFormat(words.intl).format(f.count)}</span>
            </button>
          ))}
        </div>
      ) : null}
    </section>
  );
}

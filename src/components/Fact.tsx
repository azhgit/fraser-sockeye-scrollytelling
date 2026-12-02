import { facts } from "@/lib/siteFacts";
import type { FactId } from "@/lib/facts";
import { CountUp } from "./CountUp";

/**
 * A number or name from the data, for use inside MDX: <Fact id="streamsIncluded" />.
 * Copy never types a data value by hand. An unknown id stops the build.
 */
export function Fact({ id, figures = false }: { id: FactId; figures?: boolean }) {
  const value = facts.text[id];
  if (value === undefined) throw new Error(`<Fact id="${id}" /> is not a known fact.`);
  return figures ? <span className="figures">{value}</span> : <>{value}</>;
}

/** A number that counts up when it scrolls into view: <Count of="peakShare" suffix="%" />. */
export function Count({ of, suffix }: { of: keyof typeof facts.number; suffix?: string }) {
  const value = facts.number[of];
  if (value === undefined) throw new Error(`<Count of="${of}" /> is not a known number.`);
  return <CountUp value={value} suffix={suffix} />;
}

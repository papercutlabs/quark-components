import type { Tokens } from "./types.js";

/** What a status means. "state:<name>" names one of the product's own state colours (tokens.states). */
export type StatusTone = "neutral" | "progress" | "warning" | "danger" | "success" | `state:${string}`;

/**
 * The token colour for a status, for Ant's Badge (`<Badge color={statusTone(tokens, "warning")} text="Waiting" />`).
 *
 * neutral: the muted text colour. progress: the primary colour. warning, danger, success: the status roles
 * (success falls back to the primary when the tokens have none). state:<name>: that product state's band
 * colour, or the muted colour when the tokens do not define it.
 */
export function statusTone(tokens: Tokens, tone: StatusTone): string {
  const { neutral, status } = tokens.base;
  if (tone.startsWith("state:")) return tokens.states?.[tone.slice("state:".length)]?.band ?? neutral.muted;
  switch (tone) {
    case "progress":
      return tokens.brand.primary.value;
    case "warning":
      return status.warning.fg;
    case "danger":
      return status.danger.fill;
    case "success":
      return status.success?.fg ?? tokens.brand.primary.value;
    default:
      return neutral.muted;
  }
}

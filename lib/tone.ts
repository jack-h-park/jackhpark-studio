/**
 * The five tone names of the shared guidelines (§5, D20): every badge, pill
 * and accent in the studio uses one of these. Each feature keeps its own table
 * from a domain status to a tone; this module only owns the names.
 */
export const TONES = [
  "neutral",
  "info",
  "success",
  "warning",
  "danger",
] as const;

export type Tone = (typeof TONES)[number];

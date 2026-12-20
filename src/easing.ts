/** Clamps a transition to the unit interval and eases both endpoints. */
export function smoothstep(value: number): number {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}

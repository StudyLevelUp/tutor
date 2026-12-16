/** Round the axis up to 1, 2 or 5 × 10ⁿ so there are about four gridlines. */
export function niceAxis(max: number): { top: number; step: number } {
  if (max <= 0) return { top: 4, step: 1 };
  const rough = max / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step =
    [1, 2, 5, 10].map((factor) => factor * power).find((value) => value >= rough) ?? power * 10;
  const whole = Math.max(1, Math.round(step));
  return { top: Math.ceil(max / whole) * whole, step: whole };
}

/** "0–9", "10–19", … "90–100" for the ten score bands. */
export const bandLabel = (index: number) =>
  index === 9 ? '90–100' : `${String(index * 10)}–${String(index * 10 + 9)}`;

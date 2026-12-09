/**
 * A clean count axis for a column chart: whole-number ticks on a 1/2/5 × 10^n
 * step, about four intervals, topping out at the first tick at or above the
 * data's maximum.
 */
export function countAxis(max: number, targetIntervals = 4): { top: number; ticks: number[] } {
  if (max <= 1) return { top: 1, ticks: [0, 1] };
  const rough = max / targetIntervals;
  const pow = 10 ** Math.floor(Math.log10(rough));
  const step = Math.max(1, ([1, 2, 5, 10].find((m) => m * pow >= rough) ?? 10) * pow);
  const top = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let t = 0; t <= top; t += step) ticks.push(t);
  return { top, ticks };
}

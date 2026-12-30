const clamp = (n: number) => Math.min(1, Math.max(0, n));
export const range = (p: number, a: number, b: number) =>
  clamp((p - a) / (b - a));

const LAMPORTS_PER_SOL_DIGITS = 9;

/** Converts a SOL amount (e.g. 0.05) to lamports without float rounding errors. */
export function solToLamports(sol: number): bigint {
  if (!Number.isFinite(sol) || sol < 0) throw new Error('Invalid SOL amount');
  const [whole, frac = ''] = sol.toFixed(LAMPORTS_PER_SOL_DIGITS).split('.');
  return BigInt(whole + frac.padEnd(LAMPORTS_PER_SOL_DIGITS, '0'));
}

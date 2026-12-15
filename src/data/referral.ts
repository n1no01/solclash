/** Referral rules. A referral counts only after the invited player has really played. */
export const REFERRAL = {
  /** Ranked matches the invited player must finish (bot matches count) before the referral counts. */
  matchesToQualify: 5,
  /** Every this many qualified referrals: 1 free reward pack. */
  freePackEvery: 3,
  /** Every this many qualified referrals: 1 Overlord pack. */
  overlordEvery: 10,
  /** Lifetime cap of rewarded referrals per player. */
  maxReferrals: 30,
  /** A referral code can be entered only by an account that is at most this old. */
  claimWindowHours: 48,
  /** Accounts that may join from one network (hashed IP) before more are refused. */
  maxPerNetwork: 2,
} as const;

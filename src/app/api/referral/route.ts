import { NextRequest, NextResponse } from 'next/server';
import { getSessionWallet, unauthorized } from '@/lib/auth';
import { readReferral } from '@/lib/referral';
import { REFERRAL } from '@/data/referral';

/** The signed-in player's invite code and progress. */
export async function GET(req: NextRequest) {
  const wallet = getSessionWallet(req);
  if (!wallet) return unauthorized();
  const info = await readReferral(wallet);
  return NextResponse.json({
    ...info,
    rules: {
      matchesToQualify: REFERRAL.matchesToQualify,
      freePackEvery: REFERRAL.freePackEvery,
      overlordEvery: REFERRAL.overlordEvery,
      maxReferrals: REFERRAL.maxReferrals,
    },
  });
}

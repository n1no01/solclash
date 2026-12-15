import { ImageResponse } from 'next/og';
import type { NextRequest } from 'next/server';
import { findChallengePlayer } from '@/lib/actions';
import { LOGO_DATA_URL } from '@/lib/logoData';

/** 1:1 image for the blink card: logo, the challenger's name and rating. */
export async function GET(_req: NextRequest, ctx: { params: Promise<{ player: string }> }) {
  const { player } = await ctx.params;
  const p = await findChallengePlayer(decodeURIComponent(player));
  const name = p?.name ?? 'A SolClash player';
  const sub = p ? `Rating ${p.rating}  ·  ${p.wins}W / ${p.losses}L` : 'Three lanes. Instant clashes.';

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(160deg, #1b1033 0%, #09090b 55%, #062a33 100%)',
          color: 'white',
          fontFamily: 'sans-serif',
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={LOGO_DATA_URL} width={300} height={300} alt="" style={{ borderRadius: 40 }} />
        <div style={{ display: 'flex', fontSize: 40, color: '#c4b5fd', marginTop: 36 }}>challenges you to beat their deck</div>
        <div style={{ display: 'flex', fontSize: name.length > 12 ? 78 : 96, fontWeight: 800, marginTop: 8, maxWidth: 900, textAlign: 'center' }}>{name}</div>
        <div style={{ display: 'flex', fontSize: 38, color: '#fcd34d', marginTop: 12 }}>{sub}</div>
      </div>
    ),
    { width: 800, height: 800, headers: { 'Cache-Control': 'public, max-age=300, s-maxage=300' } }
  );
}

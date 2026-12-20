import 'server-only';
import { createHmac } from 'node:crypto';
import { createUmi } from '@metaplex-foundation/umi-bundle-defaults';
import { base58 } from '@metaplex-foundation/umi/serializers';
import {
  createNoopSigner,
  createSignerFromKeypair,
  keypairIdentity,
  publicKey,
  type Umi,
} from '@metaplex-foundation/umi';
import { burnV1, create, fetchAsset, fetchCollection, Key, mplCore } from '@metaplex-foundation/mpl-core';
import { cardById } from '@/lib/pvp';
import { cardImageUrl } from '@/lib/cardImage';
import { SITE_URL } from '@/lib/site';

/** Fee for turning a card into an NFT. It covers the NFT's rent (about 0.003 SOL) and the network fee. */
export const NFT_MINT_FEE_SOL = Number(process.env.NFT_MINT_FEE_SOL ?? '0.004');
/** A reserved card is released again if the fee was not paid within this time. */
export const RESERVATION_MINUTES = 30;

const rpcUrl = () => process.env.NEXT_PUBLIC_SOLANA_RPC_URL ?? 'https://api.devnet.solana.com';

export function nftConfigured(): boolean {
  return Boolean(process.env.NFT_AUTHORITY_SECRET && process.env.NFT_COLLECTION);
}

/** The key that owns the collection and signs every mint. Accepts a JSON byte array or a base58 string. */
function authoritySecret(): Uint8Array {
  const raw = (process.env.NFT_AUTHORITY_SECRET ?? '').trim().replace(/^["']|["']$/g, '');
  if (!raw) throw new Error('Missing NFT_AUTHORITY_SECRET environment variable.');
  if (raw.startsWith('[')) return Uint8Array.from(JSON.parse(raw) as number[]);
  return base58.serialize(raw);
}

let cached: Umi | null = null;
export function getUmi(): Umi {
  if (cached) return cached;
  const umi = createUmi(rpcUrl()).use(mplCore());
  const kp = umi.eddsa.createKeypairFromSecretKey(authoritySecret());
  umi.use(keypairIdentity(kp));
  cached = umi;
  return umi;
}

export function collectionAddressString(): string {
  const c = (process.env.NFT_COLLECTION ?? '').trim().replace(/^["']|["']$/g, '');
  if (!c) throw new Error('Missing NFT_COLLECTION environment variable.');
  return c;
}

/** The NFT address for a reservation. Derived from a secret, so a retry always lands on the same address. */
function assetKeypair(umi: Umi, reservationId: string) {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error('Missing AUTH_SECRET environment variable.');
  const seed = createHmac('sha256', secret).update(`nft-asset:${reservationId}`).digest();
  return umi.eddsa.createKeypairFromSeed(new Uint8Array(seed));
}

export function assetAddressFor(reservationId: string): string {
  return String(assetKeypair(getUmi(), reservationId).publicKey);
}

export const metadataUrl = (cardId: string) => `${SITE_URL}/api/nft/meta/${encodeURIComponent(cardId)}`;

const absolute = (u: string) => (/^https?:\/\//.test(u) ? u : `${SITE_URL}${u.startsWith('/') ? '' : '/'}${u}`);

/** The JSON that wallets and marketplaces read for a card NFT. */
export function nftMetadata(cardId: string) {
  const card = cardById(cardId);
  if (!card) return null;
  // Served through this site (see rewrites in next.config.ts) so wallets can load it.
  const file = card.image.split('/').pop() ?? card.image;
  const image = process.env.NEXT_PUBLIC_CARD_IMAGES_URL ? `${SITE_URL}/nft-img/${file}` : absolute(cardImageUrl(card.image));
  return {
    name: `${card.name} (Foil)`,
    symbol: 'SOLCLASH',
    description: `${card.name}, a foil ${card.rarity.toLowerCase()} ${card.element.toLowerCase()} card from SolClash. ${card.effect.description} Import it back into the game at solclash.xyz.`,
    image,
    external_url: SITE_URL,
    attributes: [
      { trait_type: 'Element', value: card.element },
      { trait_type: 'Rarity', value: card.rarity },
      { trait_type: 'ATK', value: card.atk },
      { trait_type: 'Finish', value: 'Foil' },
    ],
    properties: { category: 'image', files: [{ uri: image, type: 'image/webp' }] },
  };
}

export interface AssetState {
  /** True while the NFT exists (not burned). */
  live: boolean;
  owner?: string;
  inCollection?: boolean;
}

/** Reads an NFT from the chain. A burned NFT leaves a one byte account behind, which counts as gone. */
export async function readAsset(address: string): Promise<AssetState> {
  const umi = getUmi();
  const account = await umi.rpc.getAccount(publicKey(address));
  if (!account.exists || account.data.length <= 1 || account.data[0] !== Key.AssetV1) return { live: false };
  const asset = await fetchAsset(umi, publicKey(address));
  const inCollection = asset.updateAuthority.type === 'Collection' && String(asset.updateAuthority.address) === collectionAddressString();
  return { live: true, owner: String(asset.owner), inCollection };
}

/** Creates the NFT in the player's wallet. The server pays; the player's fee already covered it. */
export async function mintAsset(reservationId: string, cardId: string, owner: string): Promise<string> {
  const umi = getUmi();
  const signer = createSignerFromKeypair(umi, assetKeypair(umi, reservationId));
  const card = cardById(cardId);
  if (!card) throw new Error('Unknown card.');
  const collection = await fetchCollection(umi, publicKey(collectionAddressString()));
  const res = await create(umi, {
    asset: signer,
    collection,
    name: `${card.name} (Foil)`,
    uri: metadataUrl(cardId),
    owner: publicKey(owner),
  }).sendAndConfirm(umi, { confirm: { commitment: 'confirmed' } });
  return base58.deserialize(res.signature)[0];
}

export interface WireInstruction {
  programId: string;
  keys: { pubkey: string; isSigner: boolean; isWritable: boolean }[];
  /** base64 */
  data: string;
}

/** The instruction the owner signs to burn the NFT. The browser sends it with the connected wallet. */
export function burnInstructions(owner: string, asset: string): WireInstruction[] {
  const umi = getUmi();
  const user = createNoopSigner(publicKey(owner));
  const ixs = burnV1(umi, {
    asset: publicKey(asset),
    collection: publicKey(collectionAddressString()),
    payer: user,
    authority: user,
  }).getInstructions();
  return ixs.map((ix) => ({
    programId: String(ix.programId),
    keys: ix.keys.map((k) => ({ pubkey: String(k.pubkey), isSigner: k.isSigner, isWritable: k.isWritable })),
    data: Buffer.from(ix.data).toString('base64'),
  }));
}

export const explorerUrl = (address: string) =>
  `https://explorer.solana.com/address/${address}${process.env.NEXT_PUBLIC_SOLANA_CLUSTER === 'mainnet-beta' ? '' : '?cluster=devnet'}`;
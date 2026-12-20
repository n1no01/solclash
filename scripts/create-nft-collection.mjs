// Creates the SolClash NFT collection. Run ONCE, from the project folder:
//   node --env-file=.env.local scripts/create-nft-collection.mjs
// Needs in .env.local: NFT_AUTHORITY_SECRET (the key that will own the collection, with a little SOL on it),
// NEXT_PUBLIC_SOLANA_RPC_URL (optional, devnet by default) and NEXT_PUBLIC_SITE_URL.
// It prints the collection address: put it into NFT_COLLECTION (Vercel + .env.local).
import { createUmi } from '@metaplex-foundation/umi-bundle-defaults';
import { base58 } from '@metaplex-foundation/umi/serializers';
import { generateSigner, keypairIdentity } from '@metaplex-foundation/umi';
import { createCollection, mplCore } from '@metaplex-foundation/mpl-core';

const rpc = process.env.NEXT_PUBLIC_SOLANA_RPC_URL || 'https://api.devnet.solana.com';
const site = (process.env.NEXT_PUBLIC_SITE_URL || 'https://solclash.xyz').replace(/\/+$/, '');
const raw = (process.env.NFT_AUTHORITY_SECRET || '').trim().replace(/^["']|["']$/g, '');
if (!raw) {
  console.error('Missing NFT_AUTHORITY_SECRET in .env.local');
  process.exit(1);
}

const umi = createUmi(rpc).use(mplCore());
const secret = raw.startsWith('[') ? Uint8Array.from(JSON.parse(raw)) : base58.serialize(raw);
umi.use(keypairIdentity(umi.eddsa.createKeypairFromSecretKey(secret)));
console.log('Authority wallet:', String(umi.identity.publicKey));
console.log('Balance (SOL):', Number((await umi.rpc.getBalance(umi.identity.publicKey)).basisPoints) / 1e9);

const collection = generateSigner(umi);
await createCollection(umi, {
  collection,
  name: 'SolClash Cards',
  uri: `${site}/api/nft/collection`,
}).sendAndConfirm(umi);

console.log('\nDone. Collection address:\n');
console.log('NFT_COLLECTION=' + String(collection.publicKey) + '\n');

// Adds (or updates) the royalty on the SolClash NFT collection. Run ONCE after deploy, from the project folder:
//   node --env-file=.env.local scripts/add-nft-royalties.mjs
// Needs in .env.local: NFT_AUTHORITY_SECRET (the collection's update authority), NFT_COLLECTION,
// NEXT_PUBLIC_SOLANA_RPC_URL (devnet by default). Optional: NFT_ROYALTY_BPS (default 500 = 5%),
// TREASURY_WALLET (who receives the royalty; defaults to the authority wallet).
// The royalty is set on the collection, so it applies to every card in it, old and new.
import { createUmi } from '@metaplex-foundation/umi-bundle-defaults';
import { base58 } from '@metaplex-foundation/umi/serializers';
import { keypairIdentity, publicKey } from '@metaplex-foundation/umi';
import { addCollectionPlugin, updateCollectionPlugin, fetchCollection, mplCore, ruleSet } from '@metaplex-foundation/mpl-core';

const rpc = process.env.NEXT_PUBLIC_SOLANA_RPC_URL || 'https://api.devnet.solana.com';
const raw = (process.env.NFT_AUTHORITY_SECRET || '').trim().replace(/^["']|["']$/g, '');
const collectionAddr = (process.env.NFT_COLLECTION || '').trim();
const bps = Number(process.env.NFT_ROYALTY_BPS || 500);
if (!raw || !collectionAddr) {
  console.error('Missing NFT_AUTHORITY_SECRET or NFT_COLLECTION in .env.local');
  process.exit(1);
}
if (!Number.isInteger(bps) || bps < 0 || bps > 2000) {
  console.error('NFT_ROYALTY_BPS must be a whole number from 0 to 2000 (500 = 5%).');
  process.exit(1);
}

const umi = createUmi(rpc).use(mplCore());
const secret = raw.startsWith('[') ? Uint8Array.from(JSON.parse(raw)) : base58.serialize(raw);
umi.use(keypairIdentity(umi.eddsa.createKeypairFromSecretKey(secret)));
const recipient = publicKey((process.env.TREASURY_WALLET || process.env.NEXT_PUBLIC_TREASURY_WALLET || String(umi.identity.publicKey)).trim());
const collection = await fetchCollection(umi, publicKey(collectionAddr));

// ruleSet('None'): marketplaces that respect royalties pay it, nothing is blocked. Strict enforcement would use
// ruleSet('ProgramAllowList', [[...marketplace program ids]]) but it limits where cards can be traded.
const plugin = { type: 'Royalties', basisPoints: bps, creators: [{ address: recipient, percentage: 100 }], ruleSet: ruleSet('None') };

if (collection.royalties) {
  await updateCollectionPlugin(umi, { collection: collection.publicKey, plugin }).sendAndConfirm(umi);
  console.log('Royalty updated.');
} else {
  await addCollectionPlugin(umi, { collection: collection.publicKey, plugin }).sendAndConfirm(umi);
  console.log('Royalty added.');
}
console.log(`Royalty: ${bps / 100}% to ${String(recipient)} on collection ${collectionAddr}`);

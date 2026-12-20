import { createUmi } from '@metaplex-foundation/umi-bundle-defaults';
const umi = createUmi('https://api.devnet.solana.com');
const k = umi.eddsa.generateKeypair();
console.log('ADDRESS=' + k.publicKey);
console.log('NFT_AUTHORITY_SECRET=[' + Array.from(k.secretKey).join(',') + ']');
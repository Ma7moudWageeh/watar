'use strict';
/**
 * Generates an Ed25519 signing keypair for Stage 2 offline lease tokens.
 * Private key belongs ONLY in Supabase Edge Function secrets (LICENSE_ED25519_PRIVATE_KEY).
 * Public key is bundled read-only in the desktop app (Phase S2.2).
 */
const crypto = require('crypto');

const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');

const privatePkcs8DerB64 = privateKey.export({ type: 'pkcs8', format: 'der' }).toString('base64');
const publicSpkiDerB64 = publicKey.export({ type: 'spki', format: 'der' }).toString('base64');
const publicSpkiPem = publicKey.export({ type: 'spki', format: 'pem' }).trim();

if (process.argv.includes('--json')) {
  console.log(JSON.stringify({
    algorithm: 'Ed25519',
    privateKeyPkcs8Base64: privatePkcs8DerB64,
    publicKeySpkiBase64: publicSpkiDerB64,
    publicKeySpkiPem: publicSpkiPem,
  }, null, 2));
  process.exit(0);
}

console.log('====================================================================');
console.log(' Gym Pro Stage 2 -- Ed25519 License Keypair Generated');
console.log('====================================================================\n');

console.log('1) PRIVATE KEY (Keep SECRET! Upload to Supabase Edge Secrets ONLY):');
console.log(`LICENSE_ED25519_PRIVATE_KEY=${privatePkcs8DerB64}\n`);
console.log('Supabase CLI command:');
console.log(`supabase secrets set LICENSE_ED25519_PRIVATE_KEY="${privatePkcs8DerB64}"\n`);

console.log('2) PUBLIC KEY (Safe to embed in Electron desktop client in Phase S2.2):');
console.log('--- SPKI Base64 ---');
console.log(publicSpkiDerB64);
console.log('\n--- SPKI PEM ---');
console.log(publicSpkiPem);

console.log('\nWARNING: NEVER commit the private key to Git or ship it in Electron.');

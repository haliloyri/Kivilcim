// supabase-js needs WebCrypto to protect the browser sign-in (PKCE with
// SHA-256 and a secure random verifier). Hermes has none, and without it the
// library falls back to Math.random and an unhashed challenge.
if (!globalThis.crypto?.subtle) {
  const { digest, getRandomValues, randomUUID } = require('expo-crypto');
  Object.defineProperty(globalThis, 'crypto', {
    configurable: true,
    value: { getRandomValues, randomUUID, subtle: { digest } },
  });
}

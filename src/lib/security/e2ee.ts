/**
 * End-to-End Encryption (E2EE) using Web Crypto API:
 * - Key Exchange: ECDH (P-256)
 * - Symmetric Cipher: AES-256-GCM with 12-byte random IV per message
 * - Private keys remain strictly on the client device (never sent to server).
 */

function toBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== "undefined") {
    return Buffer.from(bytes).toString("base64");
  }
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function fromBase64(b64: string): Uint8Array {
  if (typeof Buffer !== "undefined") {
    return new Uint8Array(Buffer.from(b64, "base64"));
  }
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function generateE2EEKeyPair(): Promise<{
  publicKeyJwk: JsonWebKey;
  privateKeyJwk: JsonWebKey;
  fingerprint: string;
}> {
  const keyPair = await globalThis.crypto.subtle.generateKey(
    { name: "ECDH", namedCurve: "P-256" },
    true,
    ["deriveKey"]
  );

  const publicKeyJwk = await globalThis.crypto.subtle.exportKey(
    "jwk",
    keyPair.publicKey
  );
  const privateKeyJwk = await globalThis.crypto.subtle.exportKey(
    "jwk",
    keyPair.privateKey
  );
  const fingerprint = await computeKeyFingerprint(publicKeyJwk);

  return { publicKeyJwk, privateKeyJwk, fingerprint };
}

export async function computeKeyFingerprint(
  publicKeyJwk: JsonWebKey
): Promise<string> {
  const canonical = JSON.stringify({
    crv: publicKeyJwk.crv,
    kty: publicKeyJwk.kty,
    x: publicKeyJwk.x,
    y: publicKeyJwk.y,
  });
  const digest = await globalThis.crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(canonical)
  );
  return Array.from(new Uint8Array(digest))
    .slice(0, 8)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join(":")
    .toUpperCase();
}

export async function deriveSharedAesKey(
  ownPrivateKeyJwk: JsonWebKey,
  peerPublicKeyJwk: JsonWebKey
): Promise<CryptoKey> {
  const privateKey = await globalThis.crypto.subtle.importKey(
    "jwk",
    ownPrivateKeyJwk,
    { name: "ECDH", namedCurve: "P-256" },
    false,
    ["deriveKey"]
  );

  const publicKey = await globalThis.crypto.subtle.importKey(
    "jwk",
    peerPublicKeyJwk,
    { name: "ECDH", namedCurve: "P-256" },
    false,
    []
  );

  return globalThis.crypto.subtle.deriveKey(
    { name: "ECDH", public: publicKey },
    privateKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

export async function encryptE2EEMessage(
  plaintext: string,
  sharedAesKey: CryptoKey
): Promise<{ ciphertext: string; iv: string }> {
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(plaintext);
  const encryptedBuf = await globalThis.crypto.subtle.encrypt(
    { name: "AES-GCM", iv: iv as unknown as BufferSource },
    sharedAesKey,
    encoded
  );

  return {
    ciphertext: toBase64(new Uint8Array(encryptedBuf)),
    iv: toBase64(iv),
  };
}

export async function decryptE2EEMessage(
  ciphertextB64: string,
  ivB64: string,
  sharedAesKey: CryptoKey
): Promise<string> {
  const iv = fromBase64(ivB64);
  const cipherBytes = fromBase64(ciphertextB64);

  const decryptedBuf = await globalThis.crypto.subtle.decrypt(
    { name: "AES-GCM", iv: iv as unknown as BufferSource },
    sharedAesKey,
    cipherBytes as unknown as BufferSource
  );
  return new TextDecoder().decode(decryptedBuf);
}

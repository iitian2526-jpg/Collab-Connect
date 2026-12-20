import test from "node:test";
import assert from "node:assert/strict";
import {
  computeKeyFingerprint,
  decryptE2EEMessage,
  deriveSharedAesKey,
  encryptE2EEMessage,
  generateE2EEKeyPair,
} from "../src/lib/security/e2ee";

test("ECDH P-256 + AES-256-GCM end-to-end encrypts and decrypts between Brand and Creator", async () => {
  const brandKeys = await generateE2EEKeyPair();
  const creatorKeys = await generateE2EEKeyPair();

  assert.notEqual(brandKeys.fingerprint, creatorKeys.fingerprint);
  assert.equal(
    await computeKeyFingerprint(brandKeys.publicKeyJwk),
    brandKeys.fingerprint
  );

  // Brand derives shared key using Brand Private + Creator Public
  const brandShared = await deriveSharedAesKey(
    brandKeys.privateKeyJwk,
    creatorKeys.publicKeyJwk
  );

  // Creator derives identical shared key using Creator Private + Brand Public
  const creatorShared = await deriveSharedAesKey(
    creatorKeys.privateKeyJwk,
    brandKeys.publicKeyJwk
  );

  const secretText = "Deliverable cut v2 ready — tracking code #VOLT99";
  const encrypted = await encryptE2EEMessage(secretText, brandShared);

  // Server only sees base64 ciphertext & IV, never plaintext
  assert.ok(encrypted.ciphertext.length > 16);
  assert.ok(!encrypted.ciphertext.includes("VOLT99"));

  const decrypted = await decryptE2EEMessage(
    encrypted.ciphertext,
    encrypted.iv,
    creatorShared
  );
  assert.equal(decrypted, secretText);
});

test("E2EE rejects decryption by unrelated third-party keys or tampered ciphertext", async () => {
  const brandKeys = await generateE2EEKeyPair();
  const creatorKeys = await generateE2EEKeyPair();
  const attackerKeys = await generateE2EEKeyPair();

  const brandShared = await deriveSharedAesKey(
    brandKeys.privateKeyJwk,
    creatorKeys.publicKeyJwk
  );
  const attackerShared = await deriveSharedAesKey(
    attackerKeys.privateKeyJwk,
    brandKeys.publicKeyJwk
  );

  const encrypted = await encryptE2EEMessage("Confidential rate ₹4,500", brandShared);

  await assert.rejects(
    () => decryptE2EEMessage(encrypted.ciphertext, encrypted.iv, attackerShared),
    /OperationError|unable to authenticate|decrypt/i
  );

  const creatorShared = await deriveSharedAesKey(
    creatorKeys.privateKeyJwk,
    brandKeys.publicKeyJwk
  );
  const tamperedCipher = `A${encrypted.ciphertext.slice(1)}`;
  await assert.rejects(() =>
    decryptE2EEMessage(tamperedCipher, encrypted.iv, creatorShared)
  );
});

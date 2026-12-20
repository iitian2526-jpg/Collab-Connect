"use client";

import { generateE2EEKeyPair } from "@/lib/security/e2ee";

const DB_NAME = "collabconnect-e2ee-vault";
const STORE_NAME = "keypairs";

interface StoredKeyPair {
  userId: string;
  publicKeyJwk: JsonWebKey;
  privateKeyJwk: JsonWebKey;
  fingerprint: string;
}

function openVaultDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "userId" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function readKeyPair(userId: string): Promise<StoredKeyPair | null> {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const store = tx.objectStore(STORE_NAME);
    const req = store.get(userId);
    req.onsuccess = () => resolve((req.result as StoredKeyPair) ?? null);
    req.onerror = () => reject(req.error);
  });
}

async function writeKeyPair(record: StoredKeyPair): Promise<void> {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const req = store.put(record);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

/**
 * Loads or generates the user's ECDH P-256 keypair inside browser IndexedDB.
 * Private key never leaves the device; only publicKeyJwk is published to /api/e2ee/keys.
 */
export async function ensureLocalE2EEKeyPair(
  userId: string
): Promise<StoredKeyPair> {
  const existing = await readKeyPair(userId);
  if (existing) return existing;

  const created = await generateE2EEKeyPair();
  const record: StoredKeyPair = {
    userId,
    publicKeyJwk: created.publicKeyJwk,
    privateKeyJwk: created.privateKeyJwk,
    fingerprint: created.fingerprint,
  };
  await writeKeyPair(record);
  return record;
}

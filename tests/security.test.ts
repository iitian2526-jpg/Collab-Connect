import test from "node:test";
import assert from "node:assert/strict";
import {
  signSessionValue,
  verifySignedSessionValue,
} from "../src/lib/security/crypto";
import {
  escapeCsvCell,
  isAllowedOrigin,
  isSafeHttpUrl,
  sanitizePlainText,
} from "../src/lib/security/sanitize";
import { validateUploadFile } from "../src/lib/security/upload";

test("HMAC session cookies sign and reject tampered tokens", () => {
  const token = signSessionValue("brand-1");
  assert.equal(verifySignedSessionValue(token), "brand-1");

  const tampered = token.replace("brand-1", "admin-1");
  assert.equal(verifySignedSessionValue(tampered), null);
  assert.equal(verifySignedSessionValue("invalid-cookie"), null);
});

test("XSS, dangerous URLs, and CSV formula injection are neutralized", () => {
  assert.equal(
    sanitizePlainText("<script>alert(1)</script>Hello <b>Creator</b>"),
    "alert(1)Hello Creator"
  );
  assert.equal(isSafeHttpUrl("https://instagram.com/rohan_techpune"), true);
  assert.equal(isSafeHttpUrl("javascript:alert(1)"), false);
  assert.equal(isSafeHttpUrl("data:text/html,<script>"), false);

  assert.equal(escapeCsvCell("=cmd|' /C calc'!A0"), `"'=cmd|' /C calc'!A0"`);
  assert.equal(escapeCsvCell("+SUM(A1:A2)"), `"'+SUM(A1:A2)"`);
});

test("CSRF same-origin validation blocks cross-origin mutations", () => {
  assert.equal(isAllowedOrigin("http://localhost:3000", "localhost:3000"), true);
  assert.equal(isAllowedOrigin("https://evil.example.com", "localhost:3000"), false);
  assert.equal(isAllowedOrigin(null, "localhost:3000"), true);
});

test("File upload validator blocks bad MIME, spoofed signatures, oversized files, and traversal", () => {
  const pngSig = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const valid = validateUploadFile({
    name: "portfolio-shot.png",
    type: "image/png",
    size: 1024,
    headerBytes: pngSig,
  });
  assert.equal(valid.ok, true);

  const badMime = validateUploadFile({
    name: "malware.exe",
    type: "application/x-msdownload",
    size: 512,
    headerBytes: pngSig,
  });
  assert.equal(badMime.ok, false);

  const spoofed = validateUploadFile({
    name: "fake.png",
    type: "image/png",
    size: 512,
    headerBytes: new Uint8Array([0x4d, 0x5a, 0x90, 0x00]),
  });
  assert.equal(spoofed.ok, false);

  const traversal = validateUploadFile({
    name: "../../etc/passwd.png",
    type: "image/png",
    size: 512,
    headerBytes: pngSig,
  });
  assert.equal(traversal.ok, false);

  const tooBig = validateUploadFile({
    name: "huge.png",
    type: "image/png",
    size: 10 * 1024 * 1024,
    headerBytes: pngSig,
  });
  assert.equal(tooBig.ok, false);
});

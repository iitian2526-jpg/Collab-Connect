import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import {
  calculateEscrowSplit,
  getPlanAmountInr,
  PRICING_PLANS,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from "../src/lib/payments/razorpay";

test("Pricing plans include Free, Creator Pro launch offer, and Brand Growth launch offer", () => {
  assert.equal(PRICING_PLANS.length, 3);
  assert.equal(getPlanAmountInr("free", "monthly"), 0);
  assert.equal(getPlanAmountInr("creator_pro", "monthly"), 199);
  assert.equal(getPlanAmountInr("creator_pro", "yearly"), 2999);
  assert.equal(getPlanAmountInr("brand_growth", "monthly"), 799);
  assert.equal(getPlanAmountInr("brand_growth", "yearly"), 9999);
});

test("Escrow split calculates platform commission and net creator payout accurately", () => {
  const split8 = calculateEscrowSplit(5000, 8);
  assert.equal(split8.grossAmountInr, 5000);
  assert.equal(split8.platformFeeInr, 400);
  assert.equal(split8.creatorPayoutInr, 4600);
  assert.equal(split8.platformFeeInr + split8.creatorPayoutInr, 5000);

  const split10 = calculateEscrowSplit(10000, 10);
  assert.equal(split10.platformFeeInr, 1000);
  assert.equal(split10.creatorPayoutInr, 9000);
});

test("Razorpay checkout and webhook HMAC-SHA256 signatures verify valid payloads and reject tampering", () => {
  process.env.RAZORPAY_KEY_SECRET = "test_razorpay_secret_123456";
  process.env.RAZORPAY_WEBHOOK_SECRET = "test_webhook_secret_123456";

  const orderId = "order_test_001";
  const paymentId = "pay_test_001";
  const validSig = crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");

  assert.equal(
    verifyRazorpayPaymentSignature({ orderId, paymentId, signature: validSig }),
    true
  );
  assert.equal(
    verifyRazorpayPaymentSignature({
      orderId,
      paymentId,
      signature: "0".repeat(validSig.length),
    }),
    false
  );

  const rawBody = JSON.stringify({ event: "payment.captured" });
  const webhookSig = crypto
    .createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET)
    .update(rawBody)
    .digest("hex");

  assert.equal(verifyRazorpayWebhookSignature(rawBody, webhookSig), true);
  assert.equal(
    verifyRazorpayWebhookSignature(rawBody, "tampered_signature"),
    false
  );
});

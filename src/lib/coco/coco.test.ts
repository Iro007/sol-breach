import assert from "node:assert/strict";
import test from "node:test";
import {
  COCO_CHAIN_IDS,
  POLYGON_USDC,
  buildCocoLoginMessage,
  formatCocoError,
  isCocoWebView,
} from "./constants";

test("Coco Wallet constants and non-webview detection", () => {
  assert.equal(COCO_CHAIN_IDS.POLYGON, 137);
  assert.equal(COCO_CHAIN_IDS.BASE, 8453);
  assert.equal(POLYGON_USDC, "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359");
  assert.equal(isCocoWebView(), false);
});

test("formatCocoError maps SDK error prefixes cleanly to Spanish messages", () => {
  assert.match(formatCocoError(new Error("USER_REJECTED: denied")), /Cancelaste/);
  assert.match(formatCocoError(new Error("FUNDING_PENDING: bridging")), /en camino/);
  assert.match(formatCocoError(new Error("NO_BRIDGE: missing")), /dentro de Coco Wallet/);
  assert.match(formatCocoError(new Error("INSUFFICIENT_FUNDS: 0")), /insuficiente/);
});

test("buildCocoLoginMessage creates deterministic payload for signature verification", () => {
  const msg = buildCocoLoginMessage("0x1234567890abcdef1234567890abcdef12345678", 1700000000000);
  assert.match(msg, /SOL BREACH · Coco Wallet verification/);
  assert.match(msg, /0x1234567890abcdef1234567890abcdef12345678/);
  assert.match(msg, /1700000000000/);
});

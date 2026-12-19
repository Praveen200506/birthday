#!/usr/bin/env node

/**
 * Utility script to generate SHA-256 hash for:
 *   BLOG_PIN_HASH (single 4-digit Journal PIN)
 *
 * Usage:
 *   node scripts/generate-pin-hash.mjs <your-4-digit-pin>
 *
 * Example:
 *   node scripts/generate-pin-hash.mjs <your-4-digit-pin>
 */

import crypto from "crypto";

const input = process.argv[2];

if (!input) {
  console.log("\n❌ Please provide a PIN or password to hash.");
  console.log("Usage: node scripts/generate-pin-hash.mjs <input>\n");
  console.log("Example:");
  console.log("  node scripts/generate-pin-hash.mjs <your-4-digit-pin>\n");
  process.exit(1);
}

const hash = crypto.createHash("sha256").update(input.trim()).digest("hex");

console.log("\n===========================================");
console.log("🔐 Generated SHA-256 Hash:");
console.log("===========================================");
console.log(hash);
console.log("===========================================");
console.log(`Add to your .env / Vercel Environment Variables:`);
console.log(`BLOG_PIN_HASH=${hash}\n`);

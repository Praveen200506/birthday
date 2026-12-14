import { randomBytes, scryptSync } from "node:crypto";

const code = process.argv[2];
if (!code || code.length < 4 || code.length > 128) {
  console.error("Usage: node scripts/generate-site-access-hash.mjs '<new private access code>'");
  process.exit(1);
}
const salt = randomBytes(16);
console.log(salt.toString("hex") + ":" + scryptSync(code, salt, 64).toString("hex"));

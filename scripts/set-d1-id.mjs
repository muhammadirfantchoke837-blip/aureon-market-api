import { readFileSync, writeFileSync } from "node:fs";

const id = process.argv[2] || process.env.AUREON_D1_DATABASE_ID;
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
if (!id || !uuidPattern.test(id)) {
  console.error("A valid Cloudflare D1 UUID is required.");
  process.exit(1);
}
const configPath = new URL("../wrangler.jsonc", import.meta.url);
const config = JSON.parse(readFileSync(configPath, "utf8"));
const binding = config.d1_databases?.find((item) => item.binding === "DB" && item.database_name === "aureon-paper-db");
if (!binding) throw new Error("Expected AUREON D1 binding is missing or has an unexpected name.");
const placeholder = "REPLACE_WITH_NEW_AUREON_D1_DATABASE_ID";
if (binding.database_id !== placeholder && binding.database_id !== id) {
  throw new Error("Refusing to replace a different D1 database ID. Review wrangler.jsonc manually.");
}
binding.database_id = id;
writeFileSync(configPath, JSON.stringify(config, null, 2) + "\n");
console.log("Configured the isolated aureon-paper-db binding for this deployment job.");

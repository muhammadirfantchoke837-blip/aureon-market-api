import { readFileSync } from "node:fs";

const workflow = readFileSync(new URL("../.github/workflows/deploy-worker.yml", import.meta.url), "utf8");
if (!workflow.includes("workflow_dispatch:")) throw new Error("Deployment workflow must be manually dispatched.");
if (/^\s{2,}(push|pull_request|schedule):/m.test(workflow)) throw new Error("Deployment workflow must not run on push, pull request or schedule.");
for (const required of ["CLOUDFLARE_API_TOKEN", "CLOUDFLARE_ACCOUNT_ID", "AUREON_API_TOKEN", "wrangler d1 migrations apply", "wrangler deploy", "wrangler secret put"]) {
  if (!workflow.includes(required)) throw new Error("Deployment workflow is missing required safe step: " + required);
}
console.log("Manual-only Cloudflare deployment workflow validation passed.");

import { readFileSync, existsSync } from "node:fs";

const skill = readFileSync(new URL("../SKILL.md", import.meta.url), "utf8");
const required = [
  "name: aureon-intraday-analyst",
  "description:",
  "One paper portfolio only",
  "DATA CONNECTION NOT READY",
  "top-ten scanner",
  "/v1/market/rank",
  "aureon_rank_usdt_perpetuals",
  "HTTP 501",
  "WAIT",
  "never place",
  "Dynamic risk governance",
  "Realistic paper execution"
];
for (const phrase of required) {
  if (!skill.toLowerCase().includes(phrase.toLowerCase())) {
    console.error("Missing required Skill content: " + phrase);
    process.exitCode = 1;
  }
}
for (const path of [
  "../references/API_CAPABILITIES.md",
  "../references/RISK_POLICY.md",
  "../references/DAILY_REPORT_TEMPLATE.md",
  "../references/USAGE_AND_SCHEDULES.md"
]) {
  if (!existsSync(new URL(path, import.meta.url))) {
    console.error("Missing Skill reference: " + path);
    process.exitCode = 1;
  }
}
if (skill.length > 30000) {
  console.error("Skill main instructions exceed the 30,000 character guardrail.");
  process.exitCode = 1;
}
if (!process.exitCode) console.log("AUREON Skill validation passed.");

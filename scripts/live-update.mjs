/**
 * Matchday live update.
 *
 * Runs on a short cron during Monday matchdays. It checks only the newest game
 * IDs, and only builds/deploys when a result has actually changed. Refreshes
 * current-season player stats after results move, keeping pages near-live
 * without the 1-450 scan or constant rebuild churn.
 *
 *   node scripts/live-update.mjs            (exits on non-matchdays; the day
 *                                            after a matchday also counts, for
 *                                            delayed/catch-up runs)
 *   node scripts/live-update.mjs --force    (run regardless of date; also
 *                                            enabled by FORCE=true)
 */

import { execSync, spawnSync } from "child_process";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";
import { isMatchday } from "./is-matchday.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");

function run(cmd, label) {
  console.log(`\n━━━ ${label} ━━━\n`);
  execSync(cmd, { cwd: ROOT, stdio: "inherit" });
}

function gitHasChanges(paths) {
  const r = spawnSync("git", ["diff", "--quiet", "--", ...paths], { cwd: ROOT });
  if (r.status === null) throw new Error("git diff failed");
  return r.status !== 0;
}

function changedNewsSlugs() {
  const r = spawnSync("git", ["status", "--porcelain", "--", "src/content/news"], {
    cwd: ROOT,
    encoding: "utf8",
  });
  if (r.status !== 0 || !r.stdout) return [];
  const slugs = new Set();
  for (const line of r.stdout.split(/\r?\n/)) {
    const m = line.match(/src\/content\/news\/([^/]+)\.md$/);
    if (m) slugs.add(m[1]);
  }
  return [...slugs];
}

const force = process.argv.includes("--force") || process.env.FORCE === "true";
if (!force && !isMatchday()) {
  console.log("Not a Season 4 matchday — live update skipped.");
  process.exit(0);
}

run("node scripts/scrape-fixtures.mjs", "1/9 Checking fixtures");
run("node scripts/scrape.mjs --live", "2/9 Checking latest results");

if (!gitHasChanges(["src/data/gamechangers.json", "src/data/fixtures.json"])) {
  console.log("\nNo new results — nothing to build.");
  process.exit(0);
}

run("node scripts/scrape-standings.mjs", "3/9 Refreshing standings + EP");

// Refresh current-season player stats after results change. Non-fatal so a
// player-page scrape hiccup never blocks publishing the table/results.
try {
  run("node scripts/scrape-players.mjs --current", "4/9 Refreshing current-season player stats");
} catch {
  console.warn("\n⚠️ Player stats refresh failed — continuing with existing player data.");
}

run("node scripts/generate-reports.mjs", "5/9 Generating match reports");
run("node scripts/generate-season-guide.mjs", "6/9 Refreshing the season guide");
run("node scripts/generate-team-history.mjs", "7/9 Refreshing club history");

const slugs = changedNewsSlugs();
if (slugs.length) {
  run(`node scripts/generate-og-images.mjs --slugs=${slugs.join(",")}`, "8/9 Generating new OG images");
}

run("npm run build", "9/9 Building site");
console.log("\n✓ Live update complete.");

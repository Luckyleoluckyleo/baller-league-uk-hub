import { readFileSync, appendFileSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath, pathToFileURL } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const SEASON4_PATH = resolve(__dirname, "..", "src", "data", "season4.json");

export function ukDateString(date = new Date()) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

// GitHub's scheduler can delay a Monday run past midnight, so treat the day
// after a matchday (UK time) as live too. This lets delayed/catch-up runs still
// pick up results instead of skipping the whole gameweek.
export function isMatchday(date = new Date()) {
  try {
    const season4 = JSON.parse(readFileSync(SEASON4_PATH, "utf8"));
    const dates = (season4.matchdays || []).map((m) =>
      String(m.date).trim().toLowerCase()
    );
    const today = ukDateString(date).toLowerCase();
    const yesterday = ukDateString(
      new Date(date.getTime() - 24 * 60 * 60 * 1000)
    ).toLowerCase();
    return dates.includes(today) || dates.includes(yesterday);
  } catch {
    return false;
  }
}

const invokedDirectly =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (invokedDirectly) {
  const force = process.argv.includes("--force") || process.env.FORCE === "true";
  const matchday = force || isMatchday();
  console.log(`Today (UK): ${ukDateString()} — matchday: ${matchday}`);
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT, `matchday=${matchday}\n`);
  }
}

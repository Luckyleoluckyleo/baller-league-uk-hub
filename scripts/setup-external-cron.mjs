/**
 * One-off helper to create/update the external cron-job.org jobs that trigger
 * the GitHub Actions matchday + weekly workflows. Needs two secrets in env:
 *
 *   CRONJOB_API_KEY  — cron-job.org API key (Console -> Settings)
 *   GITHUB_PAT       — fine-grained GitHub PAT with Actions: read/write on
 *                      Luckyleoluckyleo/baller-league-uk-hub
 *
 *   node scripts/setup-external-cron.mjs
 *
 * Safe to re-run: existing jobs with the same titles are updated, not duplicated.
 */

const CRONJOB_API = "https://api.cron-job.org";
const OWNER = "Luckyleoluckyleo";
const REPO = "baller-league-uk-hub";
const REF = "main";

const CRONJOB_API_KEY = process.env.CRONJOB_API_KEY;
const GITHUB_PAT = process.env.GITHUB_PAT;

if (!CRONJOB_API_KEY || !GITHUB_PAT) {
  console.error(
    "Missing env vars. Set CRONJOB_API_KEY and GITHUB_PAT, then re-run:\n" +
      '  PowerShell: $env:CRONJOB_API_KEY="..."; $env:GITHUB_PAT="..."; node scripts/setup-external-cron.mjs'
  );
  process.exit(1);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function dispatchJob(title, workflowFile, body, schedule) {
  return {
    enabled: true,
    title,
    saveResponses: false,
    url: `https://api.github.com/repos/${OWNER}/${REPO}/actions/workflows/${workflowFile}/dispatches`,
    requestMethod: 1, // POST
    requestTimeout: 30,
    schedule: {
      timezone: "UTC",
      expiresAt: 0,
      mdays: [-1],
      months: [-1],
      ...schedule,
    },
    extendedData: {
      headers: {
        Authorization: `Bearer ${GITHUB_PAT}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "Content-Type": "application/json",
      },
      body,
    },
  };
}

const MINUTES_EVERY_10 = [0, 10, 20, 30, 40, 50];
const LIVE_BODY = JSON.stringify({ ref: REF, inputs: { force: "true" } });

const JOBS = [
  dispatchJob(
    "Baller League live update (Mon)",
    "matchday-live.yml",
    LIVE_BODY,
    {
      wdays: [1],
      hours: [15, 16, 17, 18, 19, 20, 21, 22, 23],
      minutes: MINUTES_EVERY_10,
    }
  ),
  dispatchJob(
    "Baller League live update (Tue catch-up)",
    "matchday-live.yml",
    LIVE_BODY,
    {
      wdays: [2],
      hours: [0, 1],
      minutes: MINUTES_EVERY_10,
    }
  ),
  dispatchJob(
    "Baller League weekly full update (Tue)",
    "weekly-s4-update.yml",
    JSON.stringify({ ref: REF }),
    {
      wdays: [2],
      hours: [0],
      minutes: [30],
    }
  ),
];

async function cronApi(method, path, payload) {
  const resp = await fetch(`${CRONJOB_API}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${CRONJOB_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: payload ? JSON.stringify(payload) : undefined,
  });
  const text = await resp.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!resp.ok) {
    throw new Error(`${method} ${path} -> HTTP ${resp.status}: ${text.slice(0, 500)}`);
  }
  return data;
}

const existing = await cronApi("GET", "/jobs");
const byTitle = new Map((existing?.jobs || []).map((j) => [j.title, j.jobId]));

for (const job of JOBS) {
  const id = byTitle.get(job.title);
  if (id) {
    await cronApi("PATCH", `/jobs/${id}`, { job });
    console.log(`Updated: ${job.title} (jobId ${id})`);
  } else {
    const res = await cronApi("PUT", "/jobs", { job });
    console.log(`Created: ${job.title} (jobId ${res.jobId})`);
    await sleep(1100);
  }
}

console.log("\nDone. Check https://console.cron-job.org/jobs — you can trigger a test run from there.");

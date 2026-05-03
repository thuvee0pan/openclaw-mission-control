import { defineConfig } from "@playwright/test";

const fixtureRoot = `${process.cwd()}/tests/fixtures/openclaw`;

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 30_000,
  use: {
    baseURL: "http://127.0.0.1:3010",
    trace: "on-first-retry",
  },
  webServer: {
    command: "NEXT_DIST_DIR=.next-playwright npm run dev -- --hostname 127.0.0.1 --port 3010",
    url: "http://127.0.0.1:3010/tasks",
    reuseExistingServer: false,
    env: {
      NEXT_DIST_DIR: ".next-playwright",
      MISSION_CONTROL_OPENCLAW_HOME: fixtureRoot,
      MISSION_CONTROL_WORKSPACE: `${fixtureRoot}/workspace`,
      MISSION_CONTROL_FINANCE_WORKSPACE: `${fixtureRoot}/workspace-finance`,
      MISSION_CONTROL_OPENCLAW_CONFIG: `${fixtureRoot}/openclaw.json`,
      MISSION_CONTROL_CRON_JOBS: `${fixtureRoot}/cron/jobs.json`,
      MISSION_CONTROL_TASKS_JSON: `${fixtureRoot}/workspace/tasks.json`,
      MISSION_CONTROL_PROJECTS_DIR: `${fixtureRoot}/workspace/projects`,
      MISSION_CONTROL_MEMORY_DIR: `${fixtureRoot}/workspace/memory`
    }
  }
});

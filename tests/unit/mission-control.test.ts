import { beforeEach, describe, expect, it } from "vitest";

const fixtureRoot = `${process.cwd()}/tests/fixtures/openclaw`;

beforeEach(() => {
  process.env.MISSION_CONTROL_OPENCLAW_HOME = fixtureRoot;
  process.env.MISSION_CONTROL_WORKSPACE = `${fixtureRoot}/workspace`;
  process.env.MISSION_CONTROL_FINANCE_WORKSPACE = `${fixtureRoot}/workspace-finance`;
  process.env.MISSION_CONTROL_OPENCLAW_CONFIG = `${fixtureRoot}/openclaw.json`;
  process.env.MISSION_CONTROL_CRON_JOBS = `${fixtureRoot}/cron/jobs.json`;
  process.env.MISSION_CONTROL_TASKS_JSON = `${fixtureRoot}/workspace/tasks.json`;
  process.env.MISSION_CONTROL_PROJECTS_DIR = `${fixtureRoot}/workspace/projects`;
  process.env.MISSION_CONTROL_MEMORY_DIR = `${fixtureRoot}/workspace/memory`;
});

describe("getMissionControlState", () => {
  it("loads tasks, cron jobs, project cards, and activity feed from fixtures", async () => {
    const { getMissionControlState } = await import("../../src/lib/mission-control");
    const state = await getMissionControlState();

    expect(state.cronJobs).toHaveLength(2);
    expect(state.projectCards.some((project) => project.name === "Den / Mission Control")).toBe(true);
    expect(state.projectCards.some((project) => project.name === "Content Creator Agent")).toBe(true);
    expect(state.memoryFiles.some((file) => file.content.includes("Mission Control Phase 3 is complete"))).toBe(true);
    expect(state.activityFeed.length).toBeGreaterThan(0);
  });
});

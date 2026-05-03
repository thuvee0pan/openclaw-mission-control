import { promises as fs } from "node:fs";
import path from "node:path";

export type ScreenKey = "tasks" | "calendar" | "projects" | "memory" | "docs" | "office";

export type Phase = {
  id: string;
  title: string;
  status: "planned" | "in_progress" | "done" | "blocked" | string;
  startedAt?: string;
  goal?: string;
  proves?: string[];
};

export type TaskItem = {
  id: string;
  title: string;
  status: "todo" | "in_progress" | "done" | string;
  owner: string;
  projectId?: string;
  priority?: string;
  createdAt: string;
  updatedAt: string;
  notes?: string[];
};

export type ProjectItem = {
  id: string;
  name: string;
  status: string;
  owner?: string;
  summary?: string;
  workspacePath?: string;
};

export type MissionTasksFile = {
  version: number;
  updatedAt: string;
  phases: Phase[];
  tasks: TaskItem[];
  projects: ProjectItem[];
};

export type AgentCard = {
  id: string;
  name: string;
  role: string;
  workspacePath?: string;
  configured: boolean;
  status: "working" | "idle" | "offline" | "issue" | "pending";
  rawStatus?: string;
  lastUpdatedAt?: number;
  sessionId?: string;
  note: string;
};

export type CronJob = {
  id?: string;
  label?: string;
  schedule?: string;
  nextRunAt?: string;
  kind?: string;
  enabled?: boolean;
  sourcePath?: string;
};

export type FileEntry = {
  path: string;
  name: string;
  updatedAt: number;
  size: number;
  content: string;
  excerpt: string;
};

export type ProjectCard = {
  id: string;
  name: string;
  status: string;
  owner?: string;
  summary?: string;
  workspacePath?: string;
  source: "explicit" | "derived";
  docs: FileEntry[];
  memories: FileEntry[];
  docCount: number;
  memoryCount: number;
  taskCount: number;
  doneTaskCount: number;
  inProgressTaskCount: number;
  lastUpdatedAt?: number;
  linkedPaths: string[];
};

export type ActivityEvent = {
  id: string;
  timestamp: number;
  label: string;
  detail: string;
  tone: "amber" | "teal" | "red" | "slate";
};

export type MissionControlState = {
  generatedAt: string;
  missionStatement: string;
  tasksFile: MissionTasksFile;
  agents: AgentCard[];
  cronJobs: CronJob[];
  memoryFiles: FileEntry[];
  docs: FileEntry[];
  projectCards: ProjectCard[];
  activityFeed: ActivityEvent[];
  workspaceFacts: {
    mainWorkspace: string;
    financeWorkspace: string;
    openclawConfig: string;
    tasksJson: string;
    cronJobsFile: string;
    taskRunsDb: string;
  };
};

type SessionRecord = {
  updatedAt?: number;
  status?: string;
  sessionId?: string;
};

type OpenClawConfig = {
  agents?: {
    list?: Array<{ id: string }>;
  };
};

const OPENCLAW_HOME = process.env.MISSION_CONTROL_OPENCLAW_HOME ?? "/Users/saara/.openclaw";
const MAIN_WORKSPACE = process.env.MISSION_CONTROL_WORKSPACE ?? path.join(OPENCLAW_HOME, "workspace");
const FINANCE_WORKSPACE = process.env.MISSION_CONTROL_FINANCE_WORKSPACE ?? path.join(OPENCLAW_HOME, "workspace-finance");
const OPENCLAW_CONFIG = process.env.MISSION_CONTROL_OPENCLAW_CONFIG ?? path.join(OPENCLAW_HOME, "openclaw.json");
const TASKS_JSON = process.env.MISSION_CONTROL_TASKS_JSON ?? path.join(MAIN_WORKSPACE, "tasks.json");
const CRON_JOBS_FILE = process.env.MISSION_CONTROL_CRON_JOBS ?? path.join(OPENCLAW_HOME, "cron", "jobs.json");
const TASK_RUNS_DB = process.env.MISSION_CONTROL_TASK_RUNS_DB ?? path.join(OPENCLAW_HOME, "tasks", "runs.sqlite");
const PROJECTS_DIR = process.env.MISSION_CONTROL_PROJECTS_DIR ?? path.join(MAIN_WORKSPACE, "projects");
const MEMORY_DIR = process.env.MISSION_CONTROL_MEMORY_DIR ?? path.join(MAIN_WORKSPACE, "memory");

const MISSION_STATEMENT =
  "Build an always-on AI crew that autonomously creates content, code, and products for Lonely Octopus while managing the systems of Thuvee's work and personal life.";

const AGENT_MAP = [
  {
    id: "main",
    name: "Sara",
    role: "Chief of Staff",
    workspacePath: MAIN_WORKSPACE,
    sessionsFile: path.join(OPENCLAW_HOME, "agents", "main", "sessions", "sessions.json"),
  },
  {
    id: "finance",
    name: "Pinky",
    role: "Finance Agent",
    workspacePath: FINANCE_WORKSPACE,
    sessionsFile: path.join(OPENCLAW_HOME, "agents", "finance", "sessions", "sessions.json"),
  },
  {
    id: "clyde",
    name: "Clyde",
    role: "Content Creator",
    workspacePath: undefined,
    sessionsFile: undefined,
  },
] as const;

async function readJson<T>(filePath: string, fallback: T): Promise<T> {
  try {
    const raw = await fs.readFile(filePath, "utf8");
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function safeReadText(filePath: string) {
  try {
    return await fs.readFile(filePath, "utf8");
  } catch {
    return "";
  }
}

async function safeStat(filePath: string) {
  try {
    return await fs.stat(filePath);
  } catch {
    return null;
  }
}

async function walkFiles(dir: string, matcher: (filePath: string) => boolean): Promise<FileEntry[]> {
  const entries: FileEntry[] = [];

  async function walk(current: string) {
    const dirents = await fs.readdir(current, { withFileTypes: true }).catch(() => []);

    for (const dirent of dirents) {
      const fullPath = path.join(current, dirent.name);
      if (dirent.isDirectory()) {
        await walk(fullPath);
        continue;
      }
      if (!matcher(fullPath)) continue;
      const stat = await safeStat(fullPath);
      if (!stat) continue;
      const content = await safeReadText(fullPath);
      entries.push({
        path: fullPath,
        name: path.basename(fullPath),
        updatedAt: stat.mtimeMs,
        size: stat.size,
        content,
        excerpt: firstSnippet(content),
      });
    }
  }

  await walk(dir);
  return entries.sort((a, b) => b.updatedAt - a.updatedAt);
}

async function listProjectDirectories() {
  const dirents = await fs.readdir(PROJECTS_DIR, { withFileTypes: true }).catch(() => []);
  return dirents.filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
}

function latestSessionRecord(sessionMap: Record<string, SessionRecord>, agentId: string) {
  const candidates = Object.entries(sessionMap)
    .filter(([key]) => key.startsWith(`agent:${agentId}:`))
    .map(([, value]) => value)
    .sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0));

  return candidates[0];
}

function mapAgentStatus(rawStatus: string | undefined, configured: boolean) {
  if (!configured) return "pending" as const;
  switch (rawStatus) {
    case "running":
      return "working" as const;
    case "done":
      return "idle" as const;
    case "failed":
      return "issue" as const;
    default:
      return "offline" as const;
  }
}

function agentNote(status: AgentCard["status"], rawStatus?: string) {
  if (status === "working") return "Active session in flight.";
  if (status === "idle") return "Configured and recently completed work.";
  if (status === "issue") return `Last known run failed${rawStatus ? ` (${rawStatus})` : ""}.`;
  if (status === "pending") return "Not configured yet; show as offline/pending.";
  return "Configured, but no live run is visible right now.";
}

function normalizeCronJob(input: Record<string, unknown>): CronJob {
  const schedule = typeof input.schedule === "string"
    ? input.schedule
    : typeof input.cron === "string"
      ? input.cron
      : typeof input.expression === "string"
        ? input.expression
        : undefined;

  return {
    id: typeof input.id === "string" ? input.id : undefined,
    label:
      typeof input.label === "string"
        ? input.label
        : typeof input.name === "string"
          ? input.name
          : undefined,
    schedule,
    nextRunAt: typeof input.nextRunAt === "string" ? input.nextRunAt : undefined,
    kind: typeof input.kind === "string" ? input.kind : undefined,
    enabled: typeof input.enabled === "boolean" ? input.enabled : undefined,
    sourcePath: CRON_JOBS_FILE,
  };
}

function humanizeProjectId(projectId: string) {
  return projectId
    .split(/[-_]/g)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function firstParagraph(markdown: string) {
  const lines = markdown
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#") && !line.startsWith("-") && !line.startsWith("|") && !line.startsWith("_"));
  return lines[0];
}

function firstSnippet(text: string) {
  return (
    firstParagraph(text.replace(/<[^>]+>/g, " "))
      ?.replace(/\s+/g, " ")
      .slice(0, 220) ?? ""
  );
}

function fileBelongsToProject(filePath: string) {
  const relative = path.relative(PROJECTS_DIR, filePath);
  const segments = relative.split(path.sep);
  if (segments.length < 2) return null;
  return segments[0];
}

async function buildProjectCards(tasksFile: MissionTasksFile, docs: FileEntry[], memoryFiles: FileEntry[]) {
  const explicitProjects = new Map(tasksFile.projects.map((project) => [project.id, project]));
  const projectDirs = await listProjectDirectories();
  const derivedIds = new Set<string>(projectDirs);
  docs.forEach((doc) => {
    const projectId = fileBelongsToProject(doc.path);
    if (projectId) derivedIds.add(projectId);
  });

  const allIds = Array.from(new Set([...explicitProjects.keys(), ...derivedIds]));

  const memoryTexts = await Promise.all(
    memoryFiles.map(async (file) => ({ file, text: (await safeReadText(file.path)).toLowerCase() }))
  );

  const cards = await Promise.all(
    allIds.map(async (projectId) => {
      const explicit = explicitProjects.get(projectId);
      const projectDocs = docs.filter((doc) => fileBelongsToProject(doc.path) === projectId);
      const projectTasks = tasksFile.tasks.filter((task) => task.projectId === projectId);
      const projectName = explicit?.name ?? humanizeProjectId(projectId);
      const lookupTokens = [projectId.toLowerCase(), projectName.toLowerCase()];
      const projectMemories = memoryTexts
        .filter(({ text }) => lookupTokens.some((token) => text.includes(token)))
        .map(({ file }) => file);

      const projectDir = path.join(PROJECTS_DIR, projectId);
      const readmePath = path.join(projectDir, "README.md");
      const readmeText = await safeReadText(readmePath);
      const summary = explicit?.summary ?? firstParagraph(readmeText);
      const workspacePath = explicit?.workspacePath ?? (projectDirs.includes(projectId) ? projectDir : undefined);
      const timestamps = [
        ...projectDocs.map((doc) => doc.updatedAt),
        ...projectMemories.map((file) => file.updatedAt),
        ...projectTasks.map((task) => new Date(task.updatedAt).getTime()),
      ].filter(Boolean);

      return {
        id: projectId,
        name: projectName,
        status: explicit?.status ?? (projectTasks.some((task) => task.status === "in_progress") ? "active" : "observed"),
        owner: explicit?.owner,
        summary,
        workspacePath,
        source: explicit ? "explicit" : "derived",
        docs: projectDocs,
        memories: projectMemories,
        docCount: projectDocs.length,
        memoryCount: projectMemories.length,
        taskCount: projectTasks.length,
        doneTaskCount: projectTasks.filter((task) => task.status === "done").length,
        inProgressTaskCount: projectTasks.filter((task) => task.status === "in_progress").length,
        lastUpdatedAt: timestamps.length ? Math.max(...timestamps) : undefined,
        linkedPaths: [workspacePath, ...projectDocs.map((doc) => doc.path)].filter((value): value is string => Boolean(value)),
      } satisfies ProjectCard;
    })
  );

  return cards.sort((a, b) => (b.lastUpdatedAt ?? 0) - (a.lastUpdatedAt ?? 0));
}


function buildActivityFeed(input: {
  generatedAt: number;
  tasks: TaskItem[];
  agents: AgentCard[];
  docs: FileEntry[];
  memoryFiles: FileEntry[];
  cronJobs: CronJob[];
}) {
  const events: ActivityEvent[] = [];

  input.tasks.forEach((task) => {
    events.push({
      id: `task-${task.id}`,
      timestamp: new Date(task.updatedAt).getTime(),
      label: `${task.owner} · ${task.status.replaceAll("_", " ")}`,
      detail: task.title,
      tone: task.status === "done" ? "teal" : task.status === "in_progress" ? "amber" : "slate",
    });
  });

  input.agents.forEach((agent) => {
    events.push({
      id: `agent-${agent.id}`,
      timestamp: agent.lastUpdatedAt ?? input.generatedAt,
      label: `${agent.name} · ${agent.status}`,
      detail: agent.note,
      tone: agent.status === "issue" ? "red" : agent.status === "working" ? "amber" : agent.status === "idle" ? "teal" : "slate",
    });
  });

  input.docs.slice(0, 6).forEach((doc) => {
    events.push({
      id: `doc-${doc.path}`,
      timestamp: doc.updatedAt,
      label: `Doc updated`,
      detail: doc.name,
      tone: "teal",
    });
  });

  input.memoryFiles.slice(0, 6).forEach((file) => {
    events.push({
      id: `memory-${file.path}`,
      timestamp: file.updatedAt,
      label: `Memory observed`,
      detail: file.name,
      tone: "slate",
    });
  });

  events.push({
    id: 'cron-summary',
    timestamp: input.generatedAt,
    label: 'Scheduler',
    detail: input.cronJobs.length === 0 ? 'No cron jobs scheduled yet.' : `${input.cronJobs.length} cron jobs loaded.`,
    tone: input.cronJobs.length === 0 ? 'slate' : 'amber',
  });

  return events.sort((a, b) => b.timestamp - a.timestamp).slice(0, 14);
}

export async function getMissionControlState(): Promise<MissionControlState> {
  const [tasksFile, cronFile, openclawConfig] = await Promise.all([
    readJson<MissionTasksFile>(TASKS_JSON, { version: 1, updatedAt: new Date().toISOString(), phases: [], tasks: [], projects: [] }),
    readJson<{ jobs?: Array<Record<string, unknown>> }>(CRON_JOBS_FILE, { jobs: [] }),
    readJson<OpenClawConfig>(OPENCLAW_CONFIG, { agents: { list: [] } }),
  ]);

  const configuredAgentIds = new Set<string>((openclawConfig.agents?.list ?? []).map((agent) => agent.id));

  const agents = await Promise.all(
    AGENT_MAP.map(async (agent) => {
      const sessionMap = agent.sessionsFile
        ? await readJson<Record<string, SessionRecord>>(agent.sessionsFile, {})
        : {};
      const latest = latestSessionRecord(sessionMap, agent.id);
      const configured = configuredAgentIds.has(agent.id);
      const status = mapAgentStatus(latest?.status, configured);

      return {
        id: agent.id,
        name: agent.name,
        role: agent.role,
        workspacePath: agent.workspacePath,
        configured,
        status,
        rawStatus: latest?.status,
        lastUpdatedAt: latest?.updatedAt,
        sessionId: latest?.sessionId,
        note: agentNote(status, latest?.status),
      } satisfies AgentCard;
    })
  );

  const [memoryFiles, projectDocs, rootDocs] = await Promise.all([
    walkFiles(MEMORY_DIR, (filePath) => filePath.endsWith(".md")),
    walkFiles(PROJECTS_DIR, (filePath) => filePath.endsWith(".md")),
    walkFiles(MAIN_WORKSPACE, (filePath) => path.extname(filePath) === ".html" && path.dirname(filePath) === MAIN_WORKSPACE),
  ]);

  const docs = [...projectDocs, ...rootDocs].sort((a, b) => b.updatedAt - a.updatedAt);
  const projectCards = await buildProjectCards(tasksFile, docs, memoryFiles);
  const generatedAtMs = Date.now();
  const cronJobs = (cronFile.jobs ?? []).map(normalizeCronJob);
  const activityFeed = buildActivityFeed({
    generatedAt: generatedAtMs,
    tasks: tasksFile.tasks,
    agents,
    docs,
    memoryFiles,
    cronJobs,
  });

  return {
    generatedAt: new Date().toISOString(),
    missionStatement: MISSION_STATEMENT,
    tasksFile,
    agents,
    cronJobs,
    memoryFiles,
    docs,
    projectCards,
    activityFeed,
    workspaceFacts: {
      mainWorkspace: MAIN_WORKSPACE,
      financeWorkspace: FINANCE_WORKSPACE,
      openclawConfig: OPENCLAW_CONFIG,
      tasksJson: TASKS_JSON,
      cronJobsFile: CRON_JOBS_FILE,
      taskRunsDb: TASK_RUNS_DB,
    },
  };
}

"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";
import type { MissionControlState, ScreenKey, TaskItem } from "@/lib/mission-control";

const NAV_ITEMS: { key: ScreenKey; label: string; href: string; icon: string }[] = [
  { key: "tasks", label: "Tasks", href: "/tasks", icon: "✓" },
  { key: "calendar", label: "Calendar", href: "/calendar", icon: "📅" },
  { key: "projects", label: "Projects", href: "/projects", icon: "📦" },
  { key: "memory", label: "Memory", href: "/memory", icon: "🧠" },
  { key: "docs", label: "Docs", href: "/docs", icon: "📖" },
  { key: "office", label: "Office", href: "/office", icon: "🏢" },
];

export function MissionControlClient({ initialState, screen }: { initialState: MissionControlState; screen: ScreenKey }) {
  const [state, setState] = useState(initialState);
  const [now, setNow] = useState(() => new Date(initialState.generatedAt).getTime());

  useEffect(() => {
    const clock = window.setInterval(() => setNow(Date.now()), 1000);
    const refresh = window.setInterval(async () => {
      try {
        const response = await fetch("/api/state", { cache: "no-store" });
        const next = (await response.json()) as MissionControlState;
        setState(next);
      } catch {
        // keep last good state
      }
    }, 15000);

    return () => {
      window.clearInterval(clock);
      window.clearInterval(refresh);
    };
  }, []);

  const taskColumns = useMemo(() => {
    const allTasks = state.tasksFile.tasks;
    return {
      todo: allTasks.filter((task) => task.status === "todo"),
      inProgress: allTasks.filter((task) => task.status === "in_progress"),
      done: allTasks.filter((task) => task.status === "done"),
    };
  }, [state.tasksFile.tasks]);

  return (
    <div className="min-h-screen bg-transparent text-white">
      <div className="grid min-h-screen grid-cols-[220px_minmax(0,1fr)]">
        <aside className="border-r border-white/8 bg-[#09101a]/90 px-4 py-6">
          <div className="flex h-full flex-col gap-6">
            <div className="rounded-2xl border border-amber-500/25 bg-amber-500/10 px-4 py-4 text-center shadow-[0_0_24px_rgba(215,155,45,0.18)]">
              <div className="text-3xl">🦊</div>
              <div className="mt-2 text-xs font-semibold uppercase tracking-[0.3em] text-amber-300">Den</div>
              <div className="mt-1 text-[9px] text-amber-400/70">Mission Control</div>
            </div>
            <div className="rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-2 text-center text-xs font-semibold uppercase tracking-[0.28em] text-emerald-300">
              ● Online
            </div>
            <nav className="flex flex-1 flex-col gap-3 pt-2">
              {NAV_ITEMS.map((item) => {
                const active = item.key === screen;
                return (
                  <Link
                    key={item.key}
                    href={item.href}
                    className={`flex items-center gap-3 rounded-xl border px-3 py-3 text-sm font-semibold uppercase tracking-[0.15em] transition ${
                      active
                        ? "border-amber-400/40 bg-amber-500/12 text-amber-200 shadow-[0_0_16px_rgba(215,155,45,0.16)]"
                        : "border-white/6 bg-white/[0.02] text-slate-400 hover:border-white/12 hover:text-slate-200"
                    }`}
                  >
                    <span className="text-lg">{item.icon}</span>
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        </aside>

        <main className="flex min-w-0 flex-col">
          <header className="border-b border-white/8 bg-[#08101a]/70 px-6 py-5 backdrop-blur">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="mono text-[11px] uppercase tracking-[0.3em] text-amber-300">Mission Control</div>
                <h1 className="mt-2 text-2xl font-semibold text-white">Den — live crew view</h1>
                <p className="mt-2 max-w-4xl text-sm leading-6 text-slate-300">{state.missionStatement}</p>
              </div>
              <div className="rounded-2xl border border-white/8 bg-white/[0.03] px-4 py-3 text-right">
                <div className="mono text-[11px] uppercase tracking-[0.28em] text-slate-400">Last refresh</div>
                <div className="mt-1 text-sm text-white">{formatDateTime(state.generatedAt)}</div>
                <div className="mt-1 text-xs text-slate-400">live clock {formatClock(now)}</div>
              </div>
            </div>
          </header>

          <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_340px] gap-6 px-6 py-6 xl:grid-cols-[minmax(0,1fr)_360px]">
            <section className="min-w-0 space-y-6">{renderScreen(screen, state, taskColumns, now)}</section>
            <aside className="space-y-6">
              <Panel title="Crew status" eyebrow="Live agent map">
                <div className="space-y-3">
                  {state.agents.map((agent) => (
                    <div key={agent.id} className="rounded-2xl border border-white/8 bg-white/[0.03] p-4">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <div className="text-sm font-semibold text-white">{agent.name}</div>
                          <div className="mono text-[11px] uppercase tracking-[0.22em] text-slate-400">{agent.role}</div>
                        </div>
                        <StatusPill status={agent.status} />
                      </div>
                      <p className="mt-3 text-sm leading-6 text-slate-300">{agent.note}</p>
                      <div className="mt-3 text-xs text-slate-500">
                        {agent.lastUpdatedAt ? `Updated ${timeAgo(agent.lastUpdatedAt, now)} · ` : ""}
                        {agent.workspacePath ?? "No workspace yet"}
                      </div>
                    </div>
                  ))}
                </div>
              </Panel>

              <Panel title="Scheduler" eyebrow="Cron truth">
                {state.cronJobs.length === 0 ? (
                  <EmptyState
                    title="No cron jobs found"
                    body="OpenClaw's live cron store exists, but jobs.json is empty right now. That means the Calendar screen is grounded, not blank by accident."
                  />
                ) : (
                  <div className="space-y-3">
                    {state.cronJobs.map((job, index) => (
                      <div key={`${job.id ?? job.label ?? "job"}-${index}`} className="rounded-2xl border border-white/8 bg-white/[0.03] p-4 text-sm text-slate-200">
                        <div className="font-semibold text-white">{job.label ?? job.id ?? "Unnamed job"}</div>
                        <div className="mt-2 text-slate-400">{job.schedule ?? job.kind ?? "No schedule metadata"}</div>
                      </div>
                    ))}
                  </div>
                )}
              </Panel>

              <Panel title="Workspace facts" eyebrow="Real file anchors">
                <ul className="space-y-3 text-sm text-slate-300">
                  {Object.entries(state.workspaceFacts).map(([key, value]) => (
                    <li key={key}>
                      <div className="mono text-[11px] uppercase tracking-[0.22em] text-slate-500">{key}</div>
                      <div className="mt-1 break-all leading-6 text-slate-300">{value}</div>
                    </li>
                  ))}
                </ul>
              </Panel>
            </aside>
          </div>
        </main>
      </div>
    </div>
  );
}

function renderScreen(screen: ScreenKey, state: MissionControlState, taskColumns: Record<string, TaskItem[]>, now: number) {
  switch (screen) {
    case "tasks":
      return <TasksScreen state={state} taskColumns={taskColumns} />;
    case "calendar":
      return <CalendarScreen state={state} now={now} />;
    case "projects":
      return <ProjectsScreen state={state} now={now} />;
    case "memory":
      return <MemoryScreen state={state} now={now} />;
    case "docs":
      return <DocsScreen state={state} now={now} />;
    case "office":
      return <OfficeScreen state={state} now={now} />;
    default:
      return null;
  }
}

function TasksScreen({ state, taskColumns }: { state: MissionControlState; taskColumns: Record<string, TaskItem[]> }) {
  return (
    <>
      <Panel title="Phase tracker" eyebrow="How phases are tracked">
        <div className="grid gap-4 xl:grid-cols-4">
          {state.tasksFile.phases.map((phase) => (
            <div key={phase.id} className="rounded-3xl border border-white/8 bg-white/[0.03] p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="mono text-[11px] uppercase tracking-[0.24em] text-slate-400">{phase.id.replaceAll("-", " ")}</div>
                <StatusPill status={phase.status === "in_progress" ? "working" : phase.status === "done" ? "idle" : "pending"} label={phase.status.replaceAll("_", " ")} />
              </div>
              <div className="mt-3 text-lg font-semibold text-white">{phase.title}</div>
              {phase.goal ? <p className="mt-3 text-sm leading-6 text-slate-300">{phase.goal}</p> : null}
            </div>
          ))}
        </div>
      </Panel>

      <Panel title="Task board" eyebrow="Shared tasks.json">
        <div className="grid gap-4 xl:grid-cols-3">
          <TaskColumn title="Backlog" accent="border-slate-500/35" tasks={taskColumns.todo} />
          <TaskColumn title="In progress" accent="border-amber-500/40" tasks={taskColumns.inProgress} />
          <TaskColumn title="Done" accent="border-emerald-400/35" tasks={taskColumns.done} />
        </div>
      </Panel>
    </>
  );
}

function CalendarScreen({ state, now }: { state: MissionControlState; now: number }) {
  return (
    <Panel title="Calendar" eyebrow="Live cron + one-shots">
      <div className="mb-4 grid gap-4 md:grid-cols-3">
        <MetricCard label="Scheduled jobs" value={String(state.cronJobs.length)} tone="amber" />
        <MetricCard label="Next known run" value={state.cronJobs[0]?.nextRunAt ? formatDateTime(state.cronJobs[0].nextRunAt) : "none"} tone="teal" />
        <MetricCard label="Source of truth" value="jobs.json" tone="slate" />
      </div>

      {state.cronJobs.length === 0 ? (
        <EmptyState
          title="The scheduler is empty right now"
          body="`/Users/saara/.openclaw/cron/jobs.json` exists and currently contains zero jobs. That means Mission Control can now prove when nothing is scheduled instead of pretending there is activity."
        />
      ) : (
        <div className="space-y-4">
          {state.cronJobs.map((job, index) => (
            <div key={`${job.id ?? job.label ?? "job"}-${index}`} className="rounded-3xl border border-white/8 bg-white/[0.03] p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="text-lg font-semibold text-white">{job.label ?? job.id ?? "Unnamed job"}</div>
                  <div className="mono mt-1 text-[11px] uppercase tracking-[0.22em] text-slate-400">{job.kind ?? "cron job"}</div>
                </div>
                <StatusPill status={job.enabled === false ? "offline" : "idle"} label={job.enabled === false ? "disabled" : "scheduled"} />
              </div>
              <div className="mt-4 grid gap-4 md:grid-cols-3">
                <MiniStat label="Schedule" value={job.schedule ?? "Unknown"} />
                <MiniStat label="Next run" value={job.nextRunAt ? formatDateTime(job.nextRunAt) : "Unknown"} />
                <MiniStat label="Countdown" value={job.nextRunAt ? formatCountdown(job.nextRunAt, now) : "—"} />
              </div>
              {job.sourcePath ? <div className="mt-4 break-all text-xs text-slate-500">{job.sourcePath}</div> : null}
            </div>
          ))}
        </div>
      )}
    </Panel>
  );
}

function ProjectsScreen({ state, now }: { state: MissionControlState; now: number }) {
  return (
    <Panel title="Projects" eyebrow="Workspace-linked work">
      <div className="mb-4 grid gap-4 md:grid-cols-3">
        <MetricCard label="Projects observed" value={String(state.projectCards.length)} tone="amber" />
        <MetricCard label="Projects with tasks" value={String(state.projectCards.filter((project) => project.taskCount > 0).length)} tone="teal" />
        <MetricCard label="Docs indexed" value={String(state.docs.length)} tone="slate" />
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        {state.projectCards.map((project) => {
          const progress = project.taskCount ? Math.round((project.doneTaskCount / project.taskCount) * 100) : 0;
          return (
            <div key={project.id} className="rounded-3xl border border-white/8 bg-white/[0.03] p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-lg font-semibold text-white">{project.name}</div>
                  <div className="mono mt-1 text-[11px] uppercase tracking-[0.22em] text-slate-400">{project.status} · {project.source}</div>
                </div>
                <div className="rounded-full border border-white/8 px-3 py-1 text-xs text-slate-300">{project.taskCount} tasks</div>
              </div>

              {project.summary ? <p className="mt-3 text-sm leading-6 text-slate-300">{project.summary}</p> : null}

              <div className="mt-4 grid gap-3 md:grid-cols-3">
                <MiniStat label="Docs" value={String(project.docCount)} />
                <MiniStat label="Memory links" value={String(project.memoryCount)} />
                <MiniStat label="Updated" value={project.lastUpdatedAt ? timeAgo(project.lastUpdatedAt, now) : "unknown"} />
              </div>

              <div className="mt-4">
                <div className="mb-2 flex items-center justify-between text-xs text-slate-400">
                  <span>Task progress</span>
                  <span>{progress}%</span>
                </div>
                <div className="h-2 rounded-full bg-white/8">
                  <div className="h-2 rounded-full bg-amber-400" style={{ width: `${progress}%` }} />
                </div>
              </div>

              <div className="mt-4 space-y-2">
                {project.linkedPaths.slice(0, 3).map((linkedPath) => (
                  <div key={linkedPath} className="break-all rounded-2xl border border-white/6 bg-[#0d1521] px-3 py-2 text-xs text-slate-400">
                    {linkedPath}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

function MemoryScreen({ state, now }: { state: MissionControlState; now: number }) {
  const [query, setQuery] = useState("");
  const [selectedPath, setSelectedPath] = useState<string | null>(null);
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return state.memoryFiles;
    return state.memoryFiles.filter((file) => `${file.name} ${file.path} ${file.content}`.toLowerCase().includes(needle));
  }, [query, state.memoryFiles]);
  const selected = filtered.find((file) => file.path === selectedPath) ?? filtered[0] ?? state.memoryFiles[0];

  return (
    <Panel title="Memory" eyebrow="Real markdown history">
      <div className="mb-4 grid gap-4 md:grid-cols-3">
        <MetricCard label="Memory files" value={String(state.memoryFiles.length)} tone="amber" />
        <MetricCard label="Matches" value={String(filtered.length)} tone="teal" />
        <MetricCard label="Latest update" value={state.memoryFiles[0] ? timeAgo(state.memoryFiles[0].updatedAt, now) : "none"} tone="slate" />
      </div>

      <div className="mb-4">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search memory by date, path, or content..."
          className="w-full rounded-2xl border border-white/10 bg-[#0d1521] px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-amber-400/40"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
        <div className="max-h-[70vh] space-y-3 overflow-auto pr-2 scrollbar-thin">
          {filtered.map((file) => (
            <button
              key={file.path}
              type="button"
              onClick={() => setSelectedPath(file.path)}
              className={`block w-full rounded-2xl border p-4 text-left ${selected?.path === file.path ? "border-amber-400/35 bg-amber-500/10" : "border-white/8 bg-white/[0.03]"}`}
            >
              <div className="text-sm font-semibold text-white">{file.name}</div>
              <div className="mt-2 text-xs text-slate-400">Updated {timeAgo(file.updatedAt, now)}</div>
              <div className="mt-2 text-sm leading-6 text-slate-300">{file.excerpt || "No preview text"}</div>
            </button>
          ))}
        </div>

        <div className="rounded-3xl border border-white/8 bg-white/[0.03] p-5">
          {selected ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="text-lg font-semibold text-white">{selected.name}</div>
                  <div className="mt-1 text-xs text-slate-500">{selected.path}</div>
                </div>
                <div className="rounded-full border border-white/8 px-3 py-1 text-xs text-slate-300">{formatBytes(selected.size)}</div>
              </div>
              <pre className="mt-4 max-h-[65vh] overflow-auto whitespace-pre-wrap rounded-2xl border border-white/6 bg-[#0d1521] p-4 text-sm leading-7 text-slate-200 scrollbar-thin">{selected.content}</pre>
            </>
          ) : (
            <EmptyState title="No memory match" body="Try a different search term." />
          )}
        </div>
      </div>
    </Panel>
  );
}

function DocsScreen({ state, now }: { state: MissionControlState; now: number }) {
  const [query, setQuery] = useState("");
  const [selectedPath, setSelectedPath] = useState<string | null>(null);
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return state.docs;
    return state.docs.filter((doc) => `${doc.name} ${doc.path} ${doc.content}`.toLowerCase().includes(needle));
  }, [query, state.docs]);
  const selected = filtered.find((doc) => doc.path === selectedPath) ?? filtered[0] ?? state.docs[0];

  return (
    <Panel title="Docs" eyebrow="Generated artifacts + project docs">
      <div className="mb-4 grid gap-4 md:grid-cols-3">
        <MetricCard label="Indexed docs" value={String(state.docs.length)} tone="amber" />
        <MetricCard label="Search matches" value={String(filtered.length)} tone="teal" />
        <MetricCard label="Latest doc" value={state.docs[0] ? timeAgo(state.docs[0].updatedAt, now) : "none"} tone="slate" />
      </div>

      <div className="mb-4">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search docs by filename, path, or content..."
          className="w-full rounded-2xl border border-white/10 bg-[#0d1521] px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-amber-400/40"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
        <div className="max-h-[70vh] space-y-3 overflow-auto pr-2 scrollbar-thin">
          {filtered.map((doc) => (
            <button
              key={doc.path}
              type="button"
              onClick={() => setSelectedPath(doc.path)}
              className={`block w-full rounded-2xl border p-4 text-left ${selected?.path === doc.path ? "border-amber-400/35 bg-amber-500/10" : "border-white/8 bg-white/[0.03]"}`}
            >
              <div className="text-sm font-semibold text-white">{doc.name}</div>
              <div className="mt-2 text-xs text-slate-400">{formatBytes(doc.size)} · updated {timeAgo(doc.updatedAt, now)}</div>
              <div className="mt-2 text-sm leading-6 text-slate-300">{doc.excerpt || "No preview text"}</div>
            </button>
          ))}
        </div>

        <div className="rounded-3xl border border-white/8 bg-white/[0.03] p-5">
          {selected ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="text-lg font-semibold text-white">{selected.name}</div>
                  <div className="mt-1 text-xs text-slate-500">{selected.path}</div>
                </div>
                <div className="rounded-full border border-white/8 px-3 py-1 text-xs text-slate-300">{formatBytes(selected.size)}</div>
              </div>
              <pre className="mt-4 max-h-[65vh] overflow-auto whitespace-pre-wrap rounded-2xl border border-white/6 bg-[#0d1521] p-4 text-sm leading-7 text-slate-200 scrollbar-thin">{selected.content}</pre>
            </>
          ) : (
            <EmptyState title="No doc match" body="Try a different search term." />
          )}
        </div>
      </div>
    </Panel>
  );
}

function OfficeScreen({ state, now }: { state: MissionControlState; now: number }) {
  return (
    <Panel title="Visual Office" eyebrow="Ambient crew view">
      <div className="mb-4 overflow-hidden rounded-2xl border border-white/8 bg-[#0d1521] p-3">
        <div className="ticker-track flex min-w-max gap-3">
          {[...state.activityFeed, ...state.activityFeed].map((event, index) => (
            <TickerChip key={`${event.id}-${index}`} label={event.label} detail={event.detail} tone={event.tone} />
          ))}
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        {state.agents.map((agent) => (
          <OfficeRoom key={agent.id} name={agent.name} role={agent.role} status={agent.status} note={agent.note} updatedAt={agent.lastUpdatedAt ? timeAgo(agent.lastUpdatedAt, now) : "No session data yet"} />
        ))}
      </div>
    </Panel>
  );
}


function TickerChip({ label, detail, tone }: { label: string; detail: string; tone: "amber" | "teal" | "red" | "slate" }) {
  const toneClass = {
    amber: "border-amber-500/25 bg-amber-500/10 text-amber-100",
    teal: "border-teal-400/25 bg-teal-400/10 text-teal-100",
    red: "border-rose-400/25 bg-rose-400/10 text-rose-100",
    slate: "border-white/10 bg-white/[0.04] text-slate-200",
  }[tone];
  return (
    <div className={`flex items-center gap-2 rounded-full border px-3 py-2 text-sm ${toneClass}`}>
      <span className="mono text-[10px] uppercase tracking-[0.2em]">{label}</span>
      <span className="text-slate-300">{detail}</span>
    </div>
  );
}

function OfficeRoom({
  name,
  role,
  status,
  note,
  updatedAt,
}: {
  name: string;
  role: string;
  status: string;
  note: string;
  updatedAt: string;
}) {
  const working = status === "working";
  const warning = status === "issue";

  return (
    <div className="rounded-[28px] border border-white/8 bg-[#0b1220] p-4">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <div className="text-lg font-semibold text-white">{name}</div>
          <div className="mono text-[11px] uppercase tracking-[0.22em] text-slate-400">{role}</div>
        </div>
        <StatusPill status={status} />
      </div>

      <div className="relative h-52 overflow-hidden rounded-3xl border border-white/8 bg-[linear-gradient(180deg,#101a2a_0%,#0c1421_100%)] p-4">
        <div className="absolute inset-x-4 bottom-4 h-4 rounded-md bg-[#1a2433]" />
        <div className="absolute right-6 top-8 h-12 w-16 rounded-md border border-white/8 bg-[#162235]" />
        <div className="absolute right-10 top-12 h-4 w-8 rounded-sm bg-[#4db6ac]/70" />
        <div className="absolute right-12 top-20 h-8 w-3 rounded-sm bg-[#384759]" />
        <div className="absolute left-8 bottom-10 h-10 w-20 rounded-xl border border-white/8 bg-[#182334]" />
        <div className={`absolute ${working ? "left-16 bottom-16" : "left-4 bottom-8"}`}>
          <FoxSprite tone={warning ? "red" : working ? "amber" : "slate"} />
        </div>
        <div className="absolute inset-x-4 top-4 flex items-center justify-between">
          <div className="h-2 w-12 rounded-full bg-white/8" />
          <div className={`h-2 w-2 rounded-full ${working ? "bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.8)]" : warning ? "bg-rose-400" : "bg-slate-500"}`} />
        </div>
      </div>

      <div className="mt-4 rounded-2xl border border-white/6 bg-[#0d1521] p-4 text-sm leading-6 text-slate-300">
        {note}
        <div className="mt-2 text-xs text-slate-500">{updatedAt}</div>
      </div>
    </div>
  );
}

function FoxSprite({ tone }: { tone: "amber" | "red" | "slate" }) {
  const colors = {
    amber: { fur: "#d79b2d", inner: "#f3c86a" },
    red: { fur: "#ef6b73", inner: "#f7a1a7" },
    slate: { fur: "#9aa8bf", inner: "#d8dfec" },
  }[tone];

  return (
    <div className="relative h-16 w-14">
      <div className="absolute left-1 top-1 h-4 w-4 rotate-45 rounded-sm" style={{ backgroundColor: colors.fur }} />
      <div className="absolute right-1 top-1 h-4 w-4 rotate-45 rounded-sm" style={{ backgroundColor: colors.fur }} />
      <div className="absolute left-2 top-4 h-8 w-10 rounded-md" style={{ backgroundColor: colors.fur }} />
      <div className="absolute left-4 top-7 h-3 w-6 rounded-sm" style={{ backgroundColor: colors.inner }} />
      <div className="absolute left-4 top-6 h-1.5 w-1.5 rounded-full bg-[#08101a]" />
      <div className="absolute right-4 top-6 h-1.5 w-1.5 rounded-full bg-[#08101a]" />
      <div className="absolute left-6 top-8 h-1.5 w-2 rounded-full bg-[#08101a]" />
      <div className="absolute left-4 bottom-1 h-5 w-6 rounded-md" style={{ backgroundColor: colors.fur }} />
    </div>
  );
}

function MetricCard({ label, value, tone }: { label: string; value: string; tone: "amber" | "teal" | "slate" }) {
  const toneClass = {
    amber: "border-amber-500/25 bg-amber-500/10 text-amber-100",
    teal: "border-teal-400/25 bg-teal-400/10 text-teal-100",
    slate: "border-white/8 bg-white/[0.03] text-slate-100",
  }[tone];

  return (
    <div className={`rounded-3xl border p-4 ${toneClass}`}>
      <div className="mono text-[11px] uppercase tracking-[0.22em] text-slate-400">{label}</div>
      <div className="mt-3 text-2xl font-semibold text-white">{value}</div>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/8 bg-[#0d1521] p-3">
      <div className="mono text-[11px] uppercase tracking-[0.2em] text-slate-500">{label}</div>
      <div className="mt-2 text-sm leading-6 text-white">{value}</div>
    </div>
  );
}

function TaskColumn({ title, tasks, accent }: { title: string; tasks: TaskItem[]; accent: string }) {
  return (
    <div className={`rounded-3xl border ${accent} bg-white/[0.03] p-4`}>
      <div className="flex items-center justify-between gap-3">
        <div className="text-sm font-semibold uppercase tracking-[0.22em] text-white">{title}</div>
        <div className="rounded-full border border-white/8 px-2 py-1 text-xs text-slate-400">{tasks.length}</div>
      </div>
      <div className="mt-4 space-y-3">
        {tasks.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 p-4 text-sm text-slate-500">Nothing here yet.</div>
        ) : (
          tasks.map((task) => (
            <div key={task.id} className="rounded-2xl border border-white/8 bg-[#0d1521] p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold leading-6 text-white">{task.title}</div>
                  <div className="mono mt-1 text-[11px] uppercase tracking-[0.18em] text-slate-400">{task.id} · {task.owner}</div>
                </div>
                {task.priority ? <div className="rounded-full border border-amber-500/20 bg-amber-500/10 px-2 py-1 text-[10px] uppercase tracking-[0.2em] text-amber-200">{task.priority}</div> : null}
              </div>
              {task.notes?.length ? <p className="mt-3 text-sm leading-6 text-slate-300">{task.notes[0]}</p> : null}
              <div className="mt-3 text-xs text-slate-500">Updated {formatDateTime(task.updatedAt)}</div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function Panel({ title, eyebrow, children }: { title: string; eyebrow: string; children: ReactNode }) {
  return (
    <section className="rounded-[28px] border border-white/8 bg-[#0b1320]/88 p-5 shadow-[0_12px_50px_rgba(0,0,0,0.24)] backdrop-blur">
      <div className="mono text-[11px] uppercase tracking-[0.28em] text-amber-300">{eyebrow}</div>
      <div className="mt-2 text-xl font-semibold text-white">{title}</div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-3xl border border-dashed border-white/10 bg-white/[0.02] p-5">
      <div className="text-lg font-semibold text-white">{title}</div>
      <p className="mt-3 whitespace-pre-line text-sm leading-6 text-slate-300">{body}</p>
    </div>
  );
}

function StatusPill({ status, label }: { status: string; label?: string }) {
  const map: Record<string, string> = {
    working: "border-amber-400/30 bg-amber-500/10 text-amber-200",
    idle: "border-emerald-400/30 bg-emerald-400/10 text-emerald-200",
    issue: "border-rose-400/30 bg-rose-400/10 text-rose-200",
    pending: "border-slate-400/20 bg-slate-400/10 text-slate-300",
    offline: "border-slate-400/20 bg-slate-400/10 text-slate-300",
  };
  return <div className={`rounded-full border px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.24em] ${map[status] ?? map.offline}`}>{label ?? status}</div>;
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("en", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function formatClock(value: number) {
  return new Intl.DateTimeFormat("en", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(new Date(value));
}

function timeAgo(value: number, now: number) {
  const diff = Math.max(0, now - value);
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function formatCountdown(value: string, now: number) {
  const diff = new Date(value).getTime() - now;
  if (Number.isNaN(diff)) return "unknown";
  if (diff <= 0) return "due / passed";
  const totalMinutes = Math.floor(diff / 60000);
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

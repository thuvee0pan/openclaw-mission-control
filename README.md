# Den — Mission Control

Phase 1 scaffold for a localhost Next.js app that reads live OpenClaw workspace data.

## Data sources
- `/Users/saara/.openclaw/workspace/tasks.json`
- `/Users/saara/.openclaw/openclaw.json`
- `/Users/saara/.openclaw/cron/jobs.json`
- `/Users/saara/.openclaw/agents/*/sessions/sessions.json`
- `/Users/saara/.openclaw/workspace/memory/*.md`
- `/Users/saara/.openclaw/workspace/projects/**/*.md`

## Planned screens
- Tasks
- Calendar
- Projects
- Memory
- Docs
- Visual Office

## Current Phase 1 status
- Shared `tasks.json` introduced
- Mission Control UI scaffolded
- Live filesystem reads implemented
- Dependency install still pending because the approval flow for `npx create-next-app` / package install failed in-session

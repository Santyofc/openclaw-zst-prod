# Zona Sur Tech Ops MVP

Multi-agent operations MVP for lead intake, qualification, follow-up planning, and operator visibility.

## Apps

- `apps/api`: NestJS API, Drizzle schema, BullMQ workers, LiteLLM abstraction.
- `apps/web`: Next.js operator dashboard.

## Local setup

1. Copy `.env.example` to `.env`.
2. Start infrastructure:
   - `docker compose up -d postgres redis`
3. Install dependencies:
   - `npm install`
4. Run migrations:
   - `npm run db:migrate --workspace @zona-sur/api`
5. Seed demo data:
   - `npm run seed --workspace @zona-sur/api`
6. Start the apps:
   - API: `npm run dev:api`
   - Web: `npm run dev:web`
7. Probe OpenClaw integration when enabled:
   - `npm run openclaw:probe --workspace @zona-sur/api`

## Notes

- Business state lives in Postgres, not OpenClaw.
- Queue orchestration runs through BullMQ with auditable task and run records.
- `LLM_MOCK_MODE=true` enables deterministic local execution when LiteLLM is unavailable.
- `OPENCLAW_MODE=cli|http` enables OpenClaw as the execution plane while NestJS remains the control plane and fallback executor.
- Phase 1 OpenClaw integration uses the runtime as an optional execution adapter. If OpenClaw is unavailable or returns an invalid result, orchestration falls back to the existing inline executor and records the fallback in audit events.
- Business-agent to OpenClaw mapping currently lives in [`apps/api/src/modules/openclaw/openclaw.mappings.ts`](./apps/api/src/modules/openclaw/openclaw.mappings.ts). This is the safe source of truth until the runtime asset format for file-based subagents/flows is verified.
- The installed OpenClaw runtime on this machine appears to persist Task Flow state in `~/.openclaw/flows/registry.sqlite`, so file-based `lead_pipeline.json` scaffolds are intentionally not written yet.
- `OPENCLAW_PROBE_AGENT_ID` lets you validate a real configured OpenClaw agent before routing production tasks to it.

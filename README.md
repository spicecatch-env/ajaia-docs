# PromptCRM

PromptCRM is a scaffolded multi-tenant CRM monorepo with AI-driven module generation, RBAC, queue-backed workflows, and a split between tenant-facing and platform admin applications.

## Workspaces

- `apps/tenant-web`: Next.js tenant CRM
- `apps/admin-portal`: Next.js platform admin portal
- `apps/api`: NestJS API with Prisma and AI orchestration
- `packages/*`: shared UI, config, types, and utilities
- `infrastructure`: Redis, queue, storage, and observability helpers
- `versioning`: module/schema/metadata change tracking
- `analytics`: reporting and AI performance placeholders

## Quick Start

```bash
pnpm install
pnpm dev
```

## Notes

- This repository is a coherent starter codebase generated from the requested architecture summary.
- Dynamic schema generation and production deployment flows are stubbed at the service level and intended for project-specific hardening.

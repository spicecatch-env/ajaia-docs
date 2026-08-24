# Architecture note

## Product decision

Papertrail intentionally focuses on the loop teams repeat most: open a document, make a clear update, and give a teammate access. The UI has a single workspace instead of separate admin screens, and uses seeded identities so review is immediate rather than blocked on onboarding.

## System shape

```text
React + Vite client
  ├── Document workspace and formatting controls
  ├── Seeded-user switcher
  └── Fetch API client
          │
          ▼
Node HTTP server
  ├── Document create/update routes
  ├── Import route
  └── Share/access checks
          │
          ▼
data/store.json
  ├── users
  ├── documents
  └── per-document share records
```

The persistence layer is deliberately a small JSON store to keep the assignment zero-cost and simple to run. It persists between reloads and server restarts. The server owns write and permission decisions; the UI's separation of owned versus shared documents is presentation, not the security boundary.

## Data model

- **User:** `id`, display attributes and avatar color.
- **Document:** `id`, title, rich HTML content, owner, share entries, and update timestamp.
- **Share entry:** `userId` and `permission` (`edit` or `view`).

The editor stores reasonable rich-text HTML. This retains semantic headings, lists, strong text, emphasis, and underlines within the chosen scope. A production follow-up would use a schema-validated editor document format and sanitise inbound HTML.

## Important constraints

The server verifies that an editor is either the document owner or has a share record, and prevents a `view` share from saving. Only owners can create or alter shares. The user-switcher deliberately simulates authentication; it is not a substitute for a real session system.

## Tradeoffs and next steps

I prioritized coherent end-to-end behavior and visual clarity over a sophisticated editor dependency or real-time syncing. A production iteration would replace JSON with Postgres, add authentication, authorisation audit logs, server-side file handling, sanitisation, and optimistic concurrency/version history.

# Papertrail

Papertrail is a focused collaborative-document workspace built for the I-Native full-stack assignment. It lets reviewers create, format, persist, import, and share documents without needing an external service or account. The frontend uses React and Tailwind CSS (Tailwind's official browser build, selected because package installation is unavailable in this environment).

## Run locally

Requirements: Node.js 20+.

```bash
npm install
npm run build
npm start
```

Open [http://localhost:3002](http://localhost:3002). For frontend iteration, run `npm run dev` in one terminal and `npm run start` in another; Vite forwards API requests to port 3002.

```bash
npm test
```

## Project structure

```text
ajaia-docs/
├── src/main.tsx              # React workspace: editor, sidebar, sharing, import UI
├── src/styles.css            # Small component-specific styles; Tailwind utilities drive layout/theme
├── server.mjs                # Node API routes and static production server
├── data/store.json           # Persistent seeded users, documents, and share records
├── tests/permissions.test.mjs# Automated access-control test
├── ARCHITECTURE.md           # Product/engineering decisions
├── AI_WORKFLOW.md            # AI usage and verification note
├── SUBMISSION.md             # Final handoff checklist
└── WALKTHROUGH_URL.txt       # Video URL to complete before submission
```

### Core API surface

- `GET /api/state` — load users, documents, and sharing records.
- `POST /api/documents` — create a document for the current demo user.
- `PATCH /api/documents/:id` — save title/content after validating edit access.
- `PATCH /api/documents/:id/share` — grant or change a teammate's access; owner-only.
- `POST /api/import` — validate and import `.txt`/`.md` into an editable document.

## Reviewer guide

The app opens on a **demo account picker**. Choose an account, then use **Sign out / change demo user** at the bottom of the sidebar to test another person:

| User | Useful review flow |
| --- | --- |
| Maya Chen | Owns Q3 Product Kickoff and can share it. |
| Alex Morgan | Can edit Maya's shared kickoff document; owns Launch checklist. |
| Sam Rivera | Starts without access, useful for validating that sharing creates visibility. |

Try this path: open **Q3 Product Kickoff** → edit a heading or paragraph → click away to save → open **Share** → invite Sam → cycle to Sam's account → see the document under **Shared with me**.

## Supported import formats

`.txt` and `.md` only. Imported files become editable documents owned by the currently selected demo user. Markdown heading markers (`#` and `##`) are converted to headings; other lines are imported as paragraphs.

## Deployment

This project is ready for a Node host that supports a long-running process. Build with `npm run build`, then launch with `npm start`. The app stores its lightweight JSON database at `data/store.json`, so deploy it to a host with persistent disk. See the complete [deployment guide](DEPLOYMENT.md) for Railway (recommended) and Render instructions.

## Scope notes

Implemented: rich-text authoring, autosave, document reopening, JSON persistence, access checks, demo-user switching, owner/share distinction, text/Markdown import, basic validation, and a meaningful permission test.

Deliberately not implemented: real-time cursors, authentication, email invitations, `.docx` conversion, attachments, version history, and production file storage. With another 2–4 hours, the next priorities would be authenticated user sessions, a database-backed deployment adapter, and view-only share management/removal.
# ajaia-docs

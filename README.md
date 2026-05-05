# Collaborative Text Editor

Real-time collaborative rich-text editor built with TanStack Start, Electric SQL, and Yjs via Durable Streams. Multiple users can edit shared documents simultaneously with live presence (online user list and collaborative carets). No authentication required — users set a display name stored in `localStorage`.

## Prerequisites

- Node.js 20+
- pnpm
- PostgreSQL database
- Electric SQL source (Electric Cloud or self-hosted)

## Required Environment Variables

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Postgres connection string |
| `ELECTRIC_SOURCE_ID` | Electric Cloud source ID |
| `ELECTRIC_SECRET` | Electric Cloud auth secret |
| `VITE_YJS_SERVER_URL` | Yjs server base URL (default: `http://localhost:4438/v1/yjs/editor`) |

Copy `.env.example` to `.env` and fill in the values.

## Setup

```bash
# Install dependencies
pnpm install

# Run database migrations
pnpm generate && pnpm migrate
```

## Development

Start the Yjs dev server in one terminal:

```bash
pnpm yjs-dev
```

Start the app in another terminal:

```bash
pnpm dev
```

Open [http://localhost:5174](http://localhost:5174).

## Features

- **Document list** — create, navigate, and delete shared documents
- **Collaborative editing** — TipTap rich-text editor synced via Yjs
- **Presence** — sidebar shows all users currently in the document with colour-coded carets
- **Display name** — click your name in the presence panel to update it; propagates to other users instantly
- **No auth** — display name stored in `localStorage`, persists across refreshes

## Tech Stack

- TanStack Start (React, file-based routing, SSR)
- Electric SQL + TanStack DB for document list sync
- `@durable-streams/y-durable-streams` (`YjsProvider`) for Yjs document sync
- TipTap v3 with `@tiptap/extension-collaboration` + `@tiptap/extension-collaboration-caret`
- Drizzle ORM + Postgres for document metadata
- Tailwind CSS + Radix Themes

# Collaborative Text Editor — PLAN

## App Description

A real-time collaborative rich-text editor where multiple users can open and edit shared documents simultaneously. Presence (user carets and an online list) is provided by Yjs Awareness. No authentication — users set a display name stored in `localStorage`.

---

## User Flows

1. **Home** — User opens the app and sees a list of documents. Each row shows the document title and creation date.
2. **Create document** — User clicks "New Document", a document record is inserted into Postgres, and the user is navigated to the editor for that document.
3. **Edit document** — The editor loads, syncs the Yjs document via `YjsProvider`, and renders a TipTap rich-text editor. While syncing it shows a "Connecting…" state.
4. **Presence** — A sidebar panel lists everyone currently in the document (from Yjs Awareness). Each user has a name and a colour. Collaborative carets appear inline at other users' cursor positions.
5. **Set display name** — On first visit (or when user clicks their name chip), a small popover lets them update their name (written to `localStorage`). The new name propagates to Awareness immediately.
6. **Delete document** — From the home list, each document has a delete button (with confirmation). The document row and its Yjs data are removed.

---

## Data Model

Only document metadata is stored in Postgres. Yjs document content lives on the Durable Streams server.

```ts
// src/db/schema.ts (addition)
export const documents = pgTable("documents", {
  id: text("id").primaryKey(),           // nanoid / UUID generated client-side
  title: text("title").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
})
```

No foreign keys or extra tables needed. Yjs awareness is ephemeral (in-memory on the DS server) and does not touch Postgres.

---

## Key Technical Decisions

| Decision | Choice | Reason |
|---|---|---|
| Collaborative sync | `@durable-streams/y-durable-streams` — `YjsProvider` | Already in dependencies; purpose-built for Yjs over HTTP SSE |
| Rich-text editor | TipTap v3 with `@tiptap/extension-collaboration` + `@tiptap/extension-collaboration-caret` | Native Yjs integration; `-caret` (NOT `-cursor`) is the v3 package |
| Presence | `Awareness` from `y-protocols/awareness` wired into `YjsProvider` | Provides per-client state visible to all peers |
| Document list sync | Electric SQL shape + TanStack DB collection | Consistent with scaffold pattern |
| SSR | Home route: SSR enabled. Editor route (`/doc/$docId`): `ssr: false` | YjsProvider uses `fetch`/`EventSource` which don't exist server-side |
| Display name | `localStorage` key `collabUserName` + `collabUserColor` | No auth required; survives refreshes |
| Dev Yjs server | `DurableStreamTestServer` (port 4437) + `YjsServer` (port 4438) in `scripts/yjs-server.mjs` | Needed for local development |
| Yjs server URL | `VITE_YJS_SERVER_URL` env var, default `http://localhost:4438/v1/yjs/editor` | Allows pointing at Electric Cloud in production |
| Component key on docId | `<CollabEditor key={docId} docId={docId} />` | Forces full remount when navigating between documents (CRDTs are per-document) |

---

## Implementation Phases

### Phase 1 — Schema & Migrations

- **`src/db/schema.ts`** — Add `documents` pgTable (id text PK, title text, createdAt timestamp).
- **`src/db/zod-schemas.ts`** — Derive `insertDocumentSchema` and `selectDocumentSchema` via `drizzle-zod`.
- Run `pnpm generate && pnpm migrate` to create the table.

### Phase 2 — Collections & API Routes

- **`src/db/collections/documents.ts`** — TanStack DB `ElectricCollection` subscribing to `/api/documents/shape`.
- **`src/routes/api/documents/shape.ts`** — Electric shape proxy for the `documents` table (server-side, injects `ELECTRIC_SECRET`).
- **`src/routes/api/documents/index.ts`** — Server handlers:
  - `POST /api/documents` — insert new document row.
  - `DELETE /api/documents/$id` — delete document row.
  - `PATCH /api/documents/$id` — update title.

### Phase 3 — UI

- **`src/routes/index.tsx`** — Home page (`ssr: false` to use `useLiveQuery`):
  - List documents from the collection with title and date.
  - "New Document" button: generates a `nanoid`, POSTs to API, navigates to `/doc/$id`.
  - Delete button per row (with `e.stopPropagation()`).

- **`src/routes/doc.$docId.tsx`** — Editor page (`ssr: false`):
  - Reads `docId` from route params.
  - Renders `<CollabEditor key={docId} docId={docId} />`.
  - Back link to home.
  - Shows editable document title (inline input that PATCHes the API on blur).

- **`src/components/CollabEditor.tsx`** — Core collab component:
  - `useState` lazy init for `Y.Doc` + `Awareness` (sets name/color from localStorage).
  - `useEffect` creates `YjsProvider` with `connect: false`, attaches `synced`/`error` listeners, then calls `p.connect()`. Cleanup calls `p.destroy()`.
  - Separate cleanup `useEffect` for `awareness.destroy()` + `doc.destroy()` on unmount.
  - `useEditor` with `StarterKit.configure({ undoRedo: false })`, `Collaboration.configure({ document: doc })`, and conditional `CollaborationCaret` spread once `provider` is non-null (dep: `[provider]`).
  - Shows "Connecting…" spinner until `synced === true`.
  - Renders `<EditorContent editor={editor} />` + `<PresencePanel awareness={awareness} />`.

- **`src/components/PresencePanel.tsx`** — Sidebar/overlay:
  - Subscribes to `awareness.on("change", ...)` via `useEffect` + `useState`.
  - Lists all remote users (name + colour swatch).
  - "You" entry at the top with an inline name-edit input that calls `awareness.setLocalStateField("user", { name, color })`.

- **`src/styles.css`** — Add `CollaborationCaret` CSS (`.collaboration-carets__caret` and `.collaboration-carets__label`) for correct caret positioning and label rendering.

### Phase 4 — Dev Server Script

- **`scripts/yjs-server.mjs`** — Starts `DurableStreamTestServer` on port 4437, then `YjsServer` on port 4438 pointing at it.
- **`package.json`** — Add `"yjs-dev": "node scripts/yjs-server.mjs"` script.
- **`.env.example`** — Add `VITE_YJS_SERVER_URL=http://localhost:4438/v1/yjs/editor`.

### Phase 5 — Build / Verify

- `pnpm typecheck` — no TypeScript errors.
- `pnpm preflight` — SSR safety (no bare `useLiveQuery` in SSR routes).
- `pnpm build` — clean Vite production build.

### Phase 6 — Tests

- **`tests/documents.test.ts`** — Schema test using `generateValidRow` / `generateRowWithout` helpers:
  - Validates that a row with all required fields passes `insertDocumentSchema`.
  - Validates that a row missing `title` fails.
- **`tests/api/documents.test.ts`** — API route tests (POST creates row, DELETE removes it, PATCH updates title) using the test DB.

### Phase 7 — README

- Update `README.md` (or create one) with:
  - Prerequisites: Postgres, Node 20+, pnpm.
  - Required env vars: `DATABASE_URL`, `ELECTRIC_SOURCE_ID`, `ELECTRIC_SECRET`, `VITE_YJS_SERVER_URL`.
  - Dev start: `pnpm yjs-dev` in one terminal, `pnpm dev` in another.
  - Run migrations: `pnpm generate && pnpm migrate`.

---

## Environment Variables

| Variable | Purpose | Example |
|---|---|---|
| `DATABASE_URL` | Postgres connection string | `postgres://user:pass@localhost/mydb` |
| `ELECTRIC_SOURCE_ID` | Electric Cloud source | (from provisioning) |
| `ELECTRIC_SECRET` | Electric Cloud auth | (from provisioning) |
| `VITE_YJS_SERVER_URL` | Yjs server base URL | `http://localhost:4438/v1/yjs/editor` |

---

## Package Additions

The following packages must be installed (not yet in `package.json`):

```
@tiptap/react
@tiptap/starter-kit
@tiptap/extension-collaboration
@tiptap/extension-collaboration-caret
yjs
y-protocols
lib0
nanoid
```

Note: `@durable-streams/y-durable-streams` is already in `dependencies`. `@durable-streams/server` should be added to `devDependencies` for the local Yjs dev server.

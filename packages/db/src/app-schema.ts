import { sql } from "drizzle-orm";
import {
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { organization, user } from "./auth-schema";

export const folders = pgTable("folders", {
  id: text("id").primaryKey(),
  workspaceId: text("workspace_id")
    .notNull()
    .references(() => organization.id, { onDelete: "cascade" }),
  parentId: text("parent_id"),
  name: text("name").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const documents = pgTable(
  "documents",
  {
    id: text("id").primaryKey(),
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    folderId: text("folder_id").references(() => folders.id, { onDelete: "set null" }),
    kind: text("kind", { enum: ["design", "deck", "doc", "sheet", "image", "video", "site"] })
      .notNull()
      .default("design"),
    title: text("title").notNull().default("Untitled design"),
    meta: jsonb("meta").$type<{ w?: number; h?: number; pages?: number }>().notNull().default({}),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    trashedAt: timestamp("trashed_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at")
      .notNull()
      .defaultNow()
      .$onUpdate(() => sql`now()`),
  },
  (t) => [index("documents_workspace_updated").on(t.workspaceId, t.updatedAt)],
);

// user uploads; one row per file content per workspace (sha256 dedupes repeats)
export const assets = pgTable(
  "assets",
  {
    id: text("id").primaryKey(),
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    sha256: text("sha256").notNull(),
    url: text("url").notNull(),
    mime: text("mime").notNull(),
    bytes: integer("bytes").notNull(),
    width: integer("width").notNull(),
    height: integer("height").notNull(),
    name: text("name").notNull().default(""),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("assets_workspace_sha").on(t.workspaceId, t.sha256),
    index("assets_workspace_created").on(t.workspaceId, t.createdAt),
  ],
);

// what has been used of a shared free allowance: one count per day or month and user (or "site")
export const usedAllowance = pgTable(
  "used_allowance",
  {
    period: text("period").notNull(),
    who: text("who").notNull(),
    n: integer("n").notNull(),
  },
  (t) => [primaryKey({ columns: [t.period, t.who] })],
);

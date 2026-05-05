import { pgTable, text, timestamp } from "drizzle-orm/pg-core"

export const documents = pgTable("documents", {
	id: text("id").primaryKey(),
	title: text("title").notNull(),
	createdAt: timestamp("created_at", { withTimezone: true })
		.defaultNow()
		.notNull(),
})

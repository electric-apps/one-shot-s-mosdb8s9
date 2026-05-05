import { createSelectSchema, createInsertSchema } from "drizzle-zod"
import { documents } from "./schema"

export const selectDocumentSchema = createSelectSchema(documents)
export const insertDocumentSchema = createInsertSchema(documents)

export type Document = typeof selectDocumentSchema.type
export type NewDocument = typeof insertDocumentSchema.type

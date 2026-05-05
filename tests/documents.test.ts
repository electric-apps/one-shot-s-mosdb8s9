import { describe, it, expect } from "vitest"
import {
	insertDocumentSchema,
	selectDocumentSchema,
} from "@/db/zod-schemas"
import {
	generateValidRow,
	generateRowWithout,
} from "./helpers/schema-test-utils"

describe("document schema", () => {
	it("accepts a valid row", () => {
		const row = generateValidRow(insertDocumentSchema)
		const result = insertDocumentSchema.safeParse(row)
		expect(result.success).toBe(true)
	})

	it("rejects a row missing title", () => {
		const row = generateRowWithout(insertDocumentSchema, "title")
		const result = insertDocumentSchema.safeParse(row)
		expect(result.success).toBe(false)
	})

	it("rejects a row missing id", () => {
		const row = generateRowWithout(insertDocumentSchema, "id")
		const result = insertDocumentSchema.safeParse(row)
		expect(result.success).toBe(false)
	})

	it("selectDocumentSchema includes createdAt as Date", () => {
		const row = generateValidRow(selectDocumentSchema)
		const result = selectDocumentSchema.safeParse(row)
		expect(result.success).toBe(true)
		if (result.success) {
			expect(result.data.createdAt).toBeInstanceOf(Date)
		}
	})
})

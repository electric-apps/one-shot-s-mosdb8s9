import { createCollection } from "@tanstack/react-db"
import { electricCollectionOptions } from "@tanstack/electric-db-collection"
import { absoluteApiUrl } from "../../lib/client-url"
import { selectDocumentSchema } from "../zod-schemas"

export const documentsCollection = createCollection(
	electricCollectionOptions({
		id: "documents",
		schema: selectDocumentSchema,
		getKey: (row) => row.id,
		shapeOptions: {
			url: absoluteApiUrl("/api/documents/shape"),
			parser: {
				timestamptz: (date: string) => new Date(date),
			},
		},
		onInsert: async ({ transaction }) => {
			const { modified: doc } = transaction.mutations[0]
			const res = await fetch("/api/documents", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(doc),
			})
			if (!res.ok) throw new Error(await res.text())
			const { txid } = await res.json()
			return { txid }
		},
		onUpdate: async ({ transaction }) => {
			const { modified: doc } = transaction.mutations[0]
			const res = await fetch(`/api/documents/${doc.id}`, {
				method: "PATCH",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ title: doc.title }),
			})
			if (!res.ok) throw new Error(await res.text())
			const { txid } = await res.json()
			return { txid }
		},
		onDelete: async ({ transaction }) => {
			const { original: doc } = transaction.mutations[0]
			const res = await fetch(`/api/documents/${doc.id}`, {
				method: "DELETE",
			})
			if (!res.ok) throw new Error(await res.text())
			const { txid } = await res.json()
			return { txid }
		},
	}),
)

import { createFileRoute } from "@tanstack/react-router"
import { eq } from "drizzle-orm"
import { db } from "../../../db"
import { documents } from "../../../db/schema"
import { generateTxId } from "../../../db/utils"

const handlePatch = async ({
	request,
	params,
}: {
	request: Request
	params: { id: string }
}) => {
	const body = await request.json()
	let txid: number
	await db.transaction(async (tx) => {
		await tx
			.update(documents)
			.set({ title: body.title })
			.where(eq(documents.id, params.id))
		txid = await generateTxId(tx)
	})
	return Response.json({ txid: txid! })
}

const handleDelete = async ({
	params,
}: {
	request: Request
	params: { id: string }
}) => {
	let txid: number
	await db.transaction(async (tx) => {
		await tx.delete(documents).where(eq(documents.id, params.id))
		txid = await generateTxId(tx)
	})
	return Response.json({ txid: txid! })
}

export const Route = createFileRoute("/api/documents/$id")({
	server: {
		handlers: {
			PATCH: handlePatch,
			DELETE: handleDelete,
		},
	},
})

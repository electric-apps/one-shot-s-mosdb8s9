import { createFileRoute } from "@tanstack/react-router"
import { db } from "../../../db"
import { documents } from "../../../db/schema"
import { parseDates, generateTxId } from "../../../db/utils"

const handlePost = async ({ request }: { request: Request }) => {
	const body = parseDates(await request.json())
	let txid: number
	await db.transaction(async (tx) => {
		await tx.insert(documents).values({
			id: body.id,
			title: body.title,
		})
		txid = await generateTxId(tx)
	})
	return Response.json({ txid: txid! })
}

export const Route = createFileRoute("/api/documents/")({
	server: {
		handlers: {
			POST: handlePost,
		},
	},
})

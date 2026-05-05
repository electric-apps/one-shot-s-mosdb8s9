import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { useLiveQuery } from "@tanstack/react-db"
import { nanoid } from "nanoid"
import { documentsCollection } from "../db/collections/documents"
import { Button } from "@radix-ui/themes"

export const Route = createFileRoute("/")({
	ssr: false,
	component: Home,
})

function Home() {
	const navigate = useNavigate()
	const { data: docs = [] } = useLiveQuery((q) =>
		q
			.from({ doc: documentsCollection })
			.orderBy(({ doc }) => doc.createdAt, "desc"),
	)

	const handleNewDocument = async () => {
		const id = nanoid()
		await documentsCollection.insert({
			id,
			title: "Untitled Document",
			createdAt: new Date(),
		})
		navigate({ to: "/doc/$docId", params: { docId: id } })
	}

	const handleDelete = async (e: React.MouseEvent, id: string) => {
		e.stopPropagation()
		if (!confirm("Delete this document?")) return
		await documentsCollection.delete(id)
	}

	return (
		<div className="min-h-svh bg-gray-50 dark:bg-gray-900">
			<div className="max-w-2xl mx-auto px-4 py-10">
				<div className="flex items-center justify-between mb-8">
					<h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">
						Documents
					</h1>
					<Button size="2" onClick={handleNewDocument}>
						New Document
					</Button>
				</div>

				{docs.length === 0 ? (
					<div className="text-center py-16 text-gray-500">
						<p>No documents yet. Create one to get started.</p>
					</div>
				) : (
					<ul className="space-y-2">
						{docs.map((doc) => (
							<li
								key={doc.id}
								className="flex items-center justify-between bg-white dark:bg-gray-800 rounded-lg px-4 py-3 shadow-sm cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
								onClick={() =>
									navigate({ to: "/doc/$docId", params: { docId: doc.id } })
								}
							>
								<div>
									<p className="font-medium text-gray-900 dark:text-gray-100">
										{doc.title}
									</p>
									<p className="text-xs text-gray-400 mt-0.5">
										{doc.createdAt instanceof Date
											? doc.createdAt.toLocaleDateString()
											: new Date(doc.createdAt).toLocaleDateString()}
									</p>
								</div>
								<button
									className="text-gray-400 hover:text-red-500 transition-colors px-2 py-1 text-sm"
									onClick={(e) => handleDelete(e, doc.id)}
									aria-label="Delete document"
								>
									Delete
								</button>
							</li>
						))}
					</ul>
				)}
			</div>
		</div>
	)
}

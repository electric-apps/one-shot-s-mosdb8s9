import { createFileRoute, Link } from "@tanstack/react-router"
import { useLiveQuery, eq } from "@tanstack/react-db"
import { useState, useRef } from "react"
import { CollabEditor } from "../components/CollabEditor"
import { documentsCollection } from "../db/collections/documents"

export const Route = createFileRoute("/doc/$docId")({
	ssr: false,
	component: DocPage,
})

function DocPage() {
	const { docId } = Route.useParams()
	const { data: docs = [] } = useLiveQuery((q) =>
		q
			.from({ doc: documentsCollection })
			.where(({ doc }) => eq(doc.id, docId)),
	)

	const document = docs[0]
	const [editingTitle, setEditingTitle] = useState(false)
	const [titleInput, setTitleInput] = useState("")
	const inputRef = useRef<HTMLInputElement>(null)

	const startEditTitle = () => {
		setTitleInput(document?.title ?? "")
		setEditingTitle(true)
		setTimeout(() => inputRef.current?.select(), 0)
	}

	const saveTitle = async () => {
		const trimmed = titleInput.trim()
		if (trimmed && document && trimmed !== document.title) {
			await documentsCollection.update(docId, (draft) => {
				draft.title = trimmed
			})
		}
		setEditingTitle(false)
	}

	return (
		<div className="min-h-svh flex flex-col bg-gray-50 dark:bg-gray-900">
			{/* Header */}
			<header className="border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-4 py-3 flex items-center gap-4">
				<Link
					to="/"
					className="text-gray-500 hover:text-gray-900 dark:hover:text-gray-100 text-sm"
				>
					← Back
				</Link>
				<div className="flex-1">
					{editingTitle ? (
						<input
							ref={inputRef}
							autoFocus
							className="text-lg font-semibold bg-transparent border-b border-blue-500 outline-none w-full max-w-md"
							value={titleInput}
							onChange={(e) => setTitleInput(e.target.value)}
							onBlur={saveTitle}
							onKeyDown={(e) => {
								if (e.key === "Enter") saveTitle()
								if (e.key === "Escape") setEditingTitle(false)
							}}
						/>
					) : (
						<h1
							className="text-lg font-semibold cursor-pointer hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
							onClick={startEditTitle}
							title="Click to edit title"
						>
							{document?.title ?? "Loading…"}
						</h1>
					)}
				</div>
			</header>

			{/* Editor */}
			<main className="flex flex-1 overflow-hidden">
				<CollabEditor key={docId} docId={docId} />
			</main>
		</div>
	)
}

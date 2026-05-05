import { useState, useEffect } from "react"
import { useEditor, EditorContent } from "@tiptap/react"
import StarterKit from "@tiptap/starter-kit"
import Collaboration from "@tiptap/extension-collaboration"
import CollaborationCaret from "@tiptap/extension-collaboration-caret"
import { YjsProvider } from "@durable-streams/y-durable-streams"
import * as Y from "yjs"
import { Awareness } from "y-protocols/awareness"
import { absoluteApiUrl } from "../lib/client-url"
import { PresencePanel } from "./PresencePanel"

interface CollabEditorProps {
	docId: string
}

function getRandomColor() {
	const colors = [
		"#7c3aed",
		"#db2777",
		"#d97706",
		"#059669",
		"#2563eb",
		"#dc2626",
	]
	return colors[Math.floor(Math.random() * colors.length)]
}

function getOrInitLocalUser() {
	const name =
		localStorage.getItem("collabUserName") ||
		`User ${Math.floor(Math.random() * 1000)}`
	const color = localStorage.getItem("collabUserColor") || getRandomColor()
	localStorage.setItem("collabUserName", name)
	localStorage.setItem("collabUserColor", color)
	return { name, color }
}

export function CollabEditor({ docId }: CollabEditorProps) {
	const [{ doc, awareness }] = useState(() => {
		const d = new Y.Doc()
		const aw = new Awareness(d)
		const user = getOrInitLocalUser()
		aw.setLocalState({ user })
		return { doc: d, awareness: aw }
	})

	const [provider, setProvider] = useState<YjsProvider | null>(null)
	const [synced, setSynced] = useState(false)
	const [localUser, setLocalUser] = useState(getOrInitLocalUser)

	useEffect(() => {
		if (awareness.getLocalState() === null) {
			awareness.setLocalState({ user: getOrInitLocalUser() })
		}

		const yjsServerUrl =
			typeof window !== "undefined"
				? (import.meta.env.VITE_YJS_SERVER_URL ?? absoluteApiUrl("/api/yjs"))
				: absoluteApiUrl("/api/yjs")

		const p = new YjsProvider({
			doc,
			baseUrl: yjsServerUrl,
			docId,
			awareness,
			connect: false,
		})

		p.on("synced", (s: boolean) => {
			if (s) setSynced(true)
		})
		p.on("error", (err: Error) => {
			console.error("[YjsProvider] error:", err)
		})

		setProvider(p)
		p.connect()

		return () => {
			p.destroy()
			setProvider(null)
		}
	}, [doc, awareness, docId])

	useEffect(() => {
		return () => {
			awareness.destroy()
			doc.destroy()
		}
	}, [doc, awareness])

	const editor = useEditor(
		{
			extensions: [
				StarterKit.configure({ undoRedo: false }),
				Collaboration.configure({ document: doc }),
				...(provider
					? [
							CollaborationCaret.configure({
								provider,
								user: {
									name: localUser.name,
									color: localUser.color,
								},
							}),
						]
					: []),
			],
			editorProps: {
				attributes: {
					class:
						"prose dark:prose-invert max-w-none min-h-[60vh] focus:outline-none px-4 py-4",
				},
			},
		},
		[provider],
	)

	const handleLocalUserChange = (user: { name: string; color: string }) => {
		setLocalUser(user)
		if (editor && provider) {
			editor.extensionManager.extensions
				.filter((ext) => ext.name === "collaborationCaret")
				.forEach((ext) => {
					ext.options.user = user
				})
		}
	}

	if (!synced) {
		return (
			<div className="flex items-center justify-center h-64 text-gray-500">
				<div className="flex items-center gap-2">
					<div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
					<span>Connecting…</span>
				</div>
			</div>
		)
	}

	return (
		<div className="flex flex-1 overflow-hidden">
			<div className="flex-1 overflow-y-auto bg-white dark:bg-gray-900">
				<EditorContent editor={editor} className="h-full" />
			</div>
			<PresencePanel
				awareness={awareness}
				localUser={localUser}
				onLocalUserChange={handleLocalUserChange}
			/>
		</div>
	)
}

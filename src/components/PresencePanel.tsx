import { useState, useEffect } from "react"
import type { Awareness } from "y-protocols/awareness"

interface UserState {
	name: string
	color: string
}

interface PresencePanelProps {
	awareness: Awareness
	localUser: UserState
	onLocalUserChange: (user: UserState) => void
}

export function PresencePanel({
	awareness,
	localUser,
	onLocalUserChange,
}: PresencePanelProps) {
	const [users, setUsers] = useState<Map<number, UserState>>(new Map())
	const [editing, setEditing] = useState(false)
	const [nameInput, setNameInput] = useState(localUser.name)

	useEffect(() => {
		const update = () => {
			const states = awareness.getStates()
			const userMap = new Map<number, UserState>()
			states.forEach((state, clientId) => {
				if (state?.user) {
					userMap.set(clientId, state.user as UserState)
				}
			})
			setUsers(userMap)
		}
		awareness.on("change", update)
		update()
		return () => awareness.off("change", update)
	}, [awareness])

	const handleNameSave = () => {
		const trimmed = nameInput.trim() || "Anonymous"
		const updated = { ...localUser, name: trimmed }
		localStorage.setItem("collabUserName", trimmed)
		onLocalUserChange(updated)
		awareness.setLocalStateField("user", updated)
		setEditing(false)
	}

	const remoteUsers = Array.from(users.entries()).filter(
		([id]) => id !== awareness.clientID,
	)

	return (
		<div className="w-56 border-l border-gray-200 dark:border-gray-700 p-4 flex flex-col gap-3">
			<h2 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
				Online
			</h2>

			{/* Local user */}
			<div className="flex items-center gap-2">
				<span
					className="w-3 h-3 rounded-full flex-shrink-0"
					style={{ backgroundColor: localUser.color }}
				/>
				{editing ? (
					<input
						autoFocus
						className="text-sm border border-gray-300 dark:border-gray-600 rounded px-1 py-0.5 w-full bg-white dark:bg-gray-800"
						value={nameInput}
						onChange={(e) => setNameInput(e.target.value)}
						onBlur={handleNameSave}
						onKeyDown={(e) => {
							if (e.key === "Enter") handleNameSave()
							if (e.key === "Escape") setEditing(false)
						}}
					/>
				) : (
					<button
						className="text-sm text-gray-900 dark:text-gray-100 hover:underline text-left"
						onClick={() => {
							setNameInput(localUser.name)
							setEditing(true)
						}}
					>
						{localUser.name} <span className="text-gray-400 text-xs">(you)</span>
					</button>
				)}
			</div>

			{/* Remote users */}
			{remoteUsers.map(([id, user]) => (
				<div key={id} className="flex items-center gap-2">
					<span
						className="w-3 h-3 rounded-full flex-shrink-0"
						style={{ backgroundColor: user.color }}
					/>
					<span className="text-sm text-gray-700 dark:text-gray-300">
						{user.name}
					</span>
				</div>
			))}
		</div>
	)
}

import { createFileRoute } from "@tanstack/react-router"
import { proxyElectricRequest } from "../../../lib/electric-proxy"

export const Route = createFileRoute("/api/documents/shape")({
	server: {
		handlers: {
			GET: async ({ request }) => proxyElectricRequest(request, "documents"),
		},
	},
})

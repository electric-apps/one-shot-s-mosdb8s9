import { DurableStreamTestServer } from "@durable-streams/server"
import { YjsServer } from "@durable-streams/y-durable-streams/server"

const DS_PORT = 4437
const YJS_PORT = 4438

const dsServer = new DurableStreamTestServer({ port: DS_PORT })
await dsServer.start()
console.log(`[DS]  Storage server ready at http://localhost:${DS_PORT}`)

const yjsServer = new YjsServer({
  port: YJS_PORT,
  host: "127.0.0.1",
  dsServerUrl: `http://localhost:${DS_PORT}`,
})
await yjsServer.start()
console.log(`[Yjs] Yjs server ready at http://localhost:${YJS_PORT}`)
console.log(
  `      Set VITE_YJS_SERVER_URL=http://localhost:${YJS_PORT}/v1/yjs/editor`
)

// cPanel/Passenger startup file. Build first; Passenger supplies PORT.
const http = require("node:http")
const { isIP } = require("node:net")
const next = require("next")
const proxyHops = Number(process.env.TRUSTED_PROXY_HOPS || 0)
if (!Number.isSafeInteger(proxyHops) || proxyHops < 0 || proxyHops > 10) {
  throw new Error("TRUSTED_PROXY_HOPS must be an integer between 0 and 10")
}
process.env.MEMA_CLIENT_IP_FROM_SERVER = "1"
const listenAt = process.env.PORT || 3000
const numericPort = Number(listenAt)
const app = next({ dev: false, dir: __dirname, port: Number.isInteger(numericPort) ? numericPort : undefined })
const handle = app.getRequestHandler()
app.prepare().then(() => {
  http.createServer((req, res) => {
    const chain = req.headers["x-forwarded-for"]?.split(",")
    const forwarded = proxyHops ? chain?.at(-proxyHops)?.trim() : undefined
    req.headers["x-mema-client-ip"] = forwarded && isIP(forwarded) ? forwarded : req.socket.remoteAddress || ""
    return handle(req, res)
  }).listen(listenAt)
}).catch(error => { console.error("Next.js startup failed:", error.message); process.exit(1) })

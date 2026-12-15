// Local test server: serves ONLY the HTML pages, never keys.env / secrets.env.
// Run:  node tools/serve.mjs   then open http://127.0.0.1:8080/  (only reachable from this PC)
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const PAGES = { '/': 'index.html', '/index.html': 'index.html', '/auswertung.html': 'auswertung.html' }
const PORT = Number(process.env.PORT) || 8080

createServer(async (req, res) => {
  const file = PAGES[new URL(req.url, 'http://x').pathname]
  if (!file) { res.writeHead(404).end('not found'); return }
  try {
    const body = await readFile(join(root, file))
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }).end(body)
  } catch { res.writeHead(500).end('error') }
}).listen(PORT, '127.0.0.1', () => console.log(`serving on http://127.0.0.1:${PORT}/`))

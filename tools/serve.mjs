// Local test server: serves ONLY the public pages, never keys.env / secrets.env.
// Run:  node tools/serve.mjs   then open http://127.0.0.1:8080/  (only reachable from this PC)
// On localhost the pages always use the TEST table (see env.js).
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const HTML = 'text/html; charset=utf-8', JS = 'text/javascript; charset=utf-8'
const PAGES = {
  '/': ['index.html', HTML], '/index.html': ['index.html', HTML],
  '/auswertung.html': ['auswertung.html', HTML], '/env.js': ['env.js', JS],
}
const PORT = Number(process.env.PORT) || 8080

createServer(async (req, res) => {
  const entry = PAGES[new URL(req.url, 'http://x').pathname]
  if (!entry) { res.writeHead(404).end('not found'); return }
  try {
    const body = await readFile(join(root, entry[0]))
    res.writeHead(200, { 'Content-Type': entry[1], 'Cache-Control': 'no-store' }).end(body)
  } catch { res.writeHead(500).end('error') }
}).listen(PORT, '127.0.0.1', () => console.log(`serving on http://127.0.0.1:${PORT}/`))

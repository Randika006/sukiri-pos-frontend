import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { STATES } from './printer.mjs'

const PAGE = new URL('./page.html', import.meta.url)

const MOST_BODY = 1000

/** Shows the printers in a browser. Every change is sent to all open pages at once. */
export function createWeb(printers) {
  const pages = new Set()
  const message = () => `data: ${JSON.stringify(printers.map((printer) => printer.view()))}\n\n`

  async function answer(request, response) {
    const reply = (status, body = '') => response.writeHead(status, { 'Content-Type': 'text/plain' }).end(body)
    const { pathname } = new URL(request.url, 'http://localhost')

    if (request.method === 'GET' && pathname === '/') {
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
      response.end(await readFile(PAGE))
      return
    }
    if (request.method === 'GET' && pathname === '/events') {
      response.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' })
      response.write(message())
      pages.add(response)
      response.on('close', () => pages.delete(response))
      return
    }

    const [, id, action] = pathname.match(/^\/printers\/(\w+)\/(state|clear)$/) ?? []
    const printer = printers.find((each) => each.id === id)
    if (!printer || request.method !== 'POST') return reply(404)
    // Another website cannot send this type without permission, which it never gets.
    if (request.headers['content-type'] !== 'application/json') return reply(415)
    if (action === 'clear') {
      printer.clear()
      return reply(204)
    }
    const { state } = await readJson(request)
    if (!STATES.includes(state)) return reply(400, 'Unknown state')
    await printer.setState(state)
    reply(204)
  }

  const server = createServer((request, response) => {
    answer(request, response).catch((error) => {
      if (!response.headersSent) response.writeHead(error instanceof SyntaxError ? 400 : 500)
      response.end()
    })
  })
  return { server, update: () => pages.forEach((page) => page.write(message())) }
}

async function readJson(request) {
  let body = ''
  for await (const chunk of request) {
    body += chunk
    if (body.length > MOST_BODY) throw new SyntaxError('Too long')
  }
  return JSON.parse(body) ?? {}
}

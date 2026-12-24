import { createServer } from 'node:net'
import { createReader, statusByte } from './escpos.mjs'

export const STATES = ['on', 'off', 'paper', 'cover']

/** A paper roll does not remember, but the page should show recent tickets after a reload. */
const MOST_PAPERS = 30

/** One network printer. It is off when nothing listens at its address, just like a real one without power. */
export function createPrinter({ id, name, host, port, onChange }) {
  let state = 'off'
  let papers = []
  let nextNumber = 1
  let server

  function connect(socket) {
    const reader = createReader({
      onStatus: (kind) => socket.write(Buffer.from([statusByte(kind, state)])),
      onPaper: ({ lines, cut }) => {
        // Without paper, or with the cover open, a printer prints nothing.
        if (state === 'paper' || state === 'cover') return
        papers = [...papers, { number: nextNumber++, at: new Date().toISOString(), lines, cut }].slice(-MOST_PAPERS)
        onChange()
      },
    })
    socket.on('data', (chunk) => reader.push(chunk))
    socket.on('end', () => reader.end())
    // The other side went away. There is nobody to tell.
    socket.on('error', () => {})
  }

  const listen = () =>
    new Promise((resolve, reject) => {
      server = createServer(connect)
      server.once('error', reject)
      server.listen(port, host, resolve)
    })

  /** Does not wait for open connections, which may finish. */
  function stopListening() {
    server?.close()
    server = undefined
  }

  return {
    id,
    async setState(next) {
      if (next === state) return
      if (next === 'off') stopListening()
      else if (!server) await listen()
      state = next
      onChange()
    },
    clear() {
      papers = []
      onChange()
    },
    view: () => ({ id, name, address: `${host}:${port}`, state, papers }),
  }
}

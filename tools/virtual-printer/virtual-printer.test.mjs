// @vitest-environment node
import { connect } from 'node:net'
import { afterEach, describe, expect, it } from 'vitest'
import { createReader } from './escpos.mjs'
import { createPrinter } from './printer.mjs'
import { createWeb } from './web.mjs'

const RESET = [0x1b, 0x40]
const TALL = [0x1b, 0x21, 0x10]
const CUT = [0x1d, 0x56, 0x42, 0]
const text = (value) => [...Buffer.from(value)]

describe('the reader', () => {
  function read(chunks) {
    const papers = []
    const asked = []
    const reader = createReader({ onStatus: (kind) => asked.push(kind), onPaper: (paper) => papers.push(paper) })
    chunks.forEach((chunk) => reader.push(Buffer.from(chunk)))
    reader.end()
    return { papers, asked }
  }

  const ticket = [
    ...[0x10, 0x04, 2],
    ...RESET,
    ...TALL,
    ...text('KOT: 0057\n'),
    ...[0x1b, 0x45, 1],
    ...text('TAX INVOICE\n'),
    ...[0x1b, 0x45, 0],
    ...text('Total\n'),
    ...CUT,
  ]
  const expected = {
    asked: [2],
    papers: [
      {
        cut: true,
        lines: [
          { text: 'KOT: 0057', tall: true, bold: false },
          { text: 'TAX INVOICE', tall: true, bold: true },
          { text: 'Total', tall: true, bold: false },
        ],
      },
    ],
  }

  it('reads text, styles, questions and the cut', () => {
    expect(read([ticket])).toEqual(expected)
  })

  it('reads the same when every byte arrives alone', () => {
    expect(read(ticket.map((byte) => [byte]))).toEqual(expected)
  })

  it('shows text that was never cut off, and nothing for a mere question', () => {
    expect(read([text('Half a ticket')]).papers).toEqual([
      { cut: false, lines: [{ text: 'Half a ticket', tall: false, bold: false }] },
    ])
    expect(read([[0x10, 0x04, 4]]).papers).toEqual([])
  })
})

describe('a printer', () => {
  const PORT = 9119
  let printer
  let web

  afterEach(async () => {
    await printer.setState('off')
    web?.server.close()
    web = undefined
  })

  const create = () => createPrinter({ id: 'bill', name: 'Bill printer', host: '127.0.0.1', port: PORT, onChange() {} })

  /** Sends bytes and returns the answer once the printer hangs up. */
  const send = (bytes) =>
    new Promise((resolve, reject) => {
      const answer = []
      const socket = connect(PORT, '127.0.0.1', () => socket.end(Buffer.from(bytes)))
      socket.on('data', (chunk) => answer.push(...chunk))
      socket.on('close', () => resolve(answer))
      socket.on('error', reject)
    })

  it('prints, and answers what a real one would', async () => {
    printer = create()
    await printer.setState('on')
    expect(await send([0x10, 0x04, 2, 0x10, 0x04, 4, ...text('Hello\n'), ...CUT])).toEqual([0x12, 0x12])
    expect(printer.view().papers.map((paper) => paper.lines[0].text)).toEqual(['Hello'])

    await printer.setState('paper')
    expect(await send([0x10, 0x04, 4, ...text('Lost\n'), ...CUT])).toEqual([0x72])
    await printer.setState('cover')
    expect(await send([0x10, 0x04, 2])).toEqual([0x16])
    expect(printer.view().papers).toHaveLength(1)
  })

  it('cannot be reached while it is off, and works again afterwards', async () => {
    printer = create()
    await printer.setState('on')
    await printer.setState('off')
    await expect(send(text('Hello\n'))).rejects.toThrow('ECONNREFUSED')
    await printer.setState('on')
    await send([...text('Back\n'), ...CUT])
    expect(printer.view().papers).toHaveLength(1)
  })

  it('is switched from its page, but not by another website', async () => {
    printer = create()
    web = createWeb([printer])
    await new Promise((resolve) => web.server.listen(0, '127.0.0.1', resolve))
    const post = (body, type = 'application/json') =>
      fetch(`http://127.0.0.1:${web.server.address().port}/printers/bill/state`, {
        method: 'POST',
        headers: { 'Content-Type': type },
        body,
      })

    expect((await post('{"state":"on"}', 'text/plain')).status).toBe(415)
    expect((await post('{"state":"broken"}')).status).toBe(400)
    expect((await post('nonsense')).status).toBe(400)
    expect(printer.view().state).toBe('off')
    expect((await post('{"state":"on"}')).status).toBe(204)
    expect(printer.view().state).toBe('on')
  })
})

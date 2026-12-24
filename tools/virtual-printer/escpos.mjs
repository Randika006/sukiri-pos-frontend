/** Understands the part of ESC/POS, the language of receipt printers, that the POS uses. */

const LF = 0x0a
const DLE = 0x10
const EOT = 0x04
const ESC = 0x1b
const GS = 0x1d

/** What a printer answers to DLE EOT 2 (why offline) and 4 (paper). 0x12 means that nothing is wrong. */
const FINE = 0x12
const COVER_OPEN = FINE | 0x04
const PAPER_OUT = FINE | 0x60

/** @param {'on' | 'paper' | 'cover'} state */
export function statusByte(kind, state) {
  if (kind === 2 && state === 'cover') return COVER_OPEN
  if (kind === 4 && state === 'paper') return PAPER_OUT
  return FINE
}

/**
 * Reads the bytes of one connection. A command can arrive in pieces, so an unfinished one waits for the next piece.
 * @param {{ onStatus: (kind: number) => void, onPaper: (paper: { lines: object[], cut: boolean }) => void }} handlers
 */
export function createReader({ onStatus, onPaper }) {
  let waiting = Buffer.alloc(0)
  let style = { tall: false, bold: false }
  let text = ''
  let lines = []

  function endLine() {
    lines.push({ text, ...style })
    text = ''
  }

  function finish(cut) {
    if (text) endLine()
    if (lines.some((line) => line.text.trim())) onPaper({ lines, cut })
    lines = []
  }

  /** @returns how many bytes the command at this place has, or 0 when some are still missing */
  function read(bytes, at) {
    const [code, second, third] = [bytes[at], bytes[at + 1], bytes[at + 2]]
    const has = (length) => at + length <= bytes.length
    if (code === LF) {
      endLine()
      return 1
    }
    if (code === DLE) {
      if (!has(3)) return 0
      if (second === EOT) onStatus(third)
      return 3
    }
    if (code === ESC) {
      if (!has(2)) return 0
      if (second === 0x40) {
        style = { tall: false, bold: false }
        return 2
      }
      if (!has(3)) return 0
      if (second === 0x21) style = { tall: (third & 0x10) !== 0, bold: (third & 0x08) !== 0 }
      if (second === 0x45) style = { ...style, bold: (third & 1) !== 0 }
      return 3
    }
    if (code === GS) {
      if (!has(3)) return 0
      // "Feed and cut" has one more byte, the distance to feed.
      const length = second === 0x56 && third >= 65 ? 4 : 3
      if (!has(length)) return 0
      if (second === 0x56) finish(true)
      return length
    }
    if (code >= 0x20) text += String.fromCharCode(code)
    return 1
  }

  return {
    push(chunk) {
      const bytes = Buffer.concat([waiting, chunk])
      let at = 0
      while (at < bytes.length) {
        const length = read(bytes, at)
        if (length === 0) break
        at += length
      }
      waiting = bytes.subarray(at)
    },
    /** The connection ended. Text without a cut still hangs out of the printer. */
    end() {
      finish(false)
    },
  }
}

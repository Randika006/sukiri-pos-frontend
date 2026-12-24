/**
 * Two virtual receipt printers for demonstrations. Run "npm run printer", and start the backend with the profiles
 * dev,demo,virtual-printer. The addresses must match application-virtual-printer.properties in the backend.
 */
import { createPrinter } from './printer.mjs'
import { createWeb } from './web.mjs'

const PRINTER_PORT = 9110
const WEB_PORT = 5174

const onChange = () => web.update()
const printers = [
  createPrinter({ id: 'kitchen', name: 'Kitchen printer', host: '127.0.0.1', port: PRINTER_PORT, onChange }),
  createPrinter({ id: 'bill', name: 'Bill printer', host: '127.0.0.2', port: PRINTER_PORT, onChange }),
]
const web = createWeb(printers)

try {
  for (const printer of printers) await printer.setState('on')
  await new Promise((resolve, reject) => web.server.once('error', reject).listen(WEB_PORT, '127.0.0.1', resolve))
  console.log(`The virtual printers are on. Open http://localhost:${WEB_PORT}`)
  console.log('Press Ctrl+C to stop them.')
} catch (error) {
  console.error(
    error.code === 'EADDRINUSE'
      ? `Port ${error.port} is in use. Perhaps the virtual printers are already running in another window.`
      : error.message,
  )
  process.exit(1)
}

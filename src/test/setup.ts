import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { toast } from 'sonner'
import { afterEach } from 'vitest'

afterEach(() => {
  cleanup()
  // Messages are kept outside React, so the next test would show them again.
  toast.dismiss()
})

// jsdom does not lay out pages, so it has no ResizeObserver. Radix's Switch needs one.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
}

import '@testing-library/jest-dom/vitest'
import { cleanup, configure } from '@testing-library/react'
import { afterEach } from 'vitest'
import { http } from '../shared/api/http'

http.defaults.adapter = 'fetch'

// Route chunks are imported dynamically; the first import in a worker also
// pays the transform cost while several jsdom environments compete for the
// machine, so async queries need a budget above the default 1 s. The whole
// suite runs ~40 jsdom files in parallel, so 10 s keeps lazy routes stable
// without masking real failures.
configure({ asyncUtilTimeout: 10000 })

afterEach(() => {
  cleanup()
  window.localStorage.clear()
})

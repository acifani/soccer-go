import { homedir } from 'node:os'

if (homedir() !== process.env.SOCCER_GO_TEST_SCRATCH) {
  throw new Error('Use bun run test to run with an isolated home directory.')
}

globalThis.fetch = Object.assign(
  async () => {
    throw new Error('Unexpected network request. Mock fetch in this test.')
  },
  { preconnect: fetch.preconnect },
)

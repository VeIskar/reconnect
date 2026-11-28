import demo from './playwright.config.ts'

// The demo pictures of `npm run shots:demo`, taken on the real files of data/processed.

const servers = demo.webServer as NonNullable<typeof demo.webServer>[]

export default {
  ...demo,
  webServer: servers.map((server, index) =>
    index === 0 ? { ...server, env: { RECONNECT_DATA_DIR: 'data/processed' } } : server,
  ),
}

// Cuts the 3D scene into the flat layers of the opening. See README.md.
//   node scripts/mountain/opening.mjs <empty folder>
//   python3 scripts/mountain/opening.py <the same folder>
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { createServer } from 'vite';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright'); // installed globally, not a dependency of the app
const out = process.argv[2];
if (!out) throw new Error('Give the folder to write to');

const page = new URL('./opening.html', import.meta.url);
const server = await createServer({
  configFile: false,
  server: { port: 4210 },
  plugins: [
    {
      name: 'opening-page',
      configureServer: (vite) =>
        void vite.middlewares.use('/opening', async (_request, response) => {
          response.setHeader('content-type', 'text/html');
          response.end(await vite.transformIndexHtml('/opening', readFileSync(page, 'utf8')));
        }),
    },
  ],
});
await server.listen();
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const tab = await browser.newPage();
  tab.on('pageerror', (error) => console.error(error));
  await tab.goto('http://localhost:4210/opening');
  await tab.waitForFunction('window.layers', { timeout: 60_000 });
  for (const [name, url] of Object.entries(await tab.evaluate('window.layers'))) {
    writeFileSync(path.join(out, `${name}.png`), Buffer.from(url.split(',')[1], 'base64'));
  }
} finally {
  await browser.close();
  await server.close();
}

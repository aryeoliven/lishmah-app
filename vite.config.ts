import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { APP_ADDRESS } from './src/data/appAddress';
import { releaseProblems } from './scripts/design-check/release.mjs';

// Node's process, typed locally (the project has no @types/node)
declare const process: { env: Record<string, string | undefined> };

// A new id for every build. Netlify sets COMMIT_REF and Cloudflare sets
// WORKERS_CI_COMMIT_SHA; locally it is "local".
// The time part makes two builds of the same commit still differ.
const COMMIT =
  process.env.COMMIT_REF ?? process.env.WORKERS_CI_COMMIT_SHA ?? 'local';
const BUILD_ID = `${COMMIT.slice(0, 12)}-${Date.now().toString(36)}`;

// Writes /version.json next to the app, so a running copy can ask
// "is there a newer build than me?" without downloading the whole app.
function versionFile(): Plugin {
  return {
    name: 'lishmah-version-file',
    apply: 'build',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: JSON.stringify({ buildId: BUILD_ID }),
      });
    },
  };
}

// index.html cannot import, so the address is filled in here.
function appAddress(): Plugin {
  return {
    name: 'lishmah-app-address',
    transformIndexHtml: (html) => html.replaceAll('%APP_ADDRESS%', APP_ADDRESS),
  };
}

// Every build checks the design (docs/design.md). A release, which is Cloudflare's build of
// main, stops on a problem and is not published. Other builds only show it.
function designCheck(): Plugin {
  return {
    name: 'lishmah-design-check',
    apply: 'build',
    async buildStart() {
      const problems = await releaseProblems();
      if (problems.length === 0) return;
      const text = `The design check found ${problems.length} problem(s):\n${problems.join('\n')}`;
      if (process.env.WORKERS_CI_BRANCH === 'main') this.error(text);
      else this.warn(text);
    },
  };
}

export default defineConfig({
  plugins: [react(), versionFile(), appAddress(), designCheck()],
  define: {
    __APP_BUILD_ID__: JSON.stringify(BUILD_ID),
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          supabase: ['@supabase/supabase-js'],
        },
      },
    },
  },
});

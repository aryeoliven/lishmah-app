// Every text that users see can be edited in the admin panel: a text in he.ts needs a row in
// editableTexts.ts. If a text really should not be edited there, add it below with the reason.
import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';

const LEFT_OUT = [
  [/^(admin|setupNotice)\./, 'only admins and developers see it'],
  [/Aria$/, 'for screen readers'],
  [/^(about\.(linksLabel|closeBtn)|invite\.targetLabel|study\.progressValue)$/, 'for screen readers'],
  [/^study\.settings\.font(Smaller|Larger)$/, 'for screen readers'],
  [/^brand$/, 'the name of the app'],
  [/^legal\.(updatedDate|updated|consentBefore|consentAnd|backBtn)$/, 'an edit under legal moves the date of the documents'],
  [/^(stats\.currentStreakLine|invite\.joinedNotice|victory\.collectedPearlsLine)$/, 'only chooses between texts that have a row'],
  [/^chavura\.(shkoyachCount|treasureRatio|deckCounter|writerCharCounter)$/, 'only numbers'],
  [/^study\.(verseProgressCounter|verseBadge|chapterVerseBadge)$/, 'numbers turned into Hebrew letters'],
  [/^quiz\.blankToken$/, 'the empty line of a missing word'],
  [/^(account\.defaultReaderName|firstStudy\.saved(Title|Way)|reminders\.why\.saved(InApp|InPhone))$/, 'saved with the data, so it has to stay the same'],
  [/^steps\.(fridayClusterLabel|aliyot\.\d\.shortNum)$/, 'not shown anywhere today'],
  [
    /^chavura\.(studyTimePlaceholder|incomingEncourage|leaderBadge|encourageBtn|sentBtn|whatsappEncourageText|parashaIdeaSubtitle|allMembersWroteBadge|emptyIdeasTitle|editMyIdeaBtn|confirmDeleteNote(Prompt|Yes)|noteDeletedToast)$/,
    'not shown to users today',
  ],
];

const server = await createServer({
  configFile: false,
  logLevel: 'error',
  appType: 'custom',
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true },
});
const { HE } = await server.ssrLoadModule('/src/i18n/he.ts');
const { TEXT_SECTIONS } = await server.ssrLoadModule('/src/i18n/editableTexts.ts');
await server.close();

const pathsOf = (node, prefix = '') =>
  Object.entries(node).flatMap(([key, value]) =>
    value && typeof value === 'object' ? pathsOf(value, `${prefix}${key}.`) : [prefix + key]
  );
const all = pathsOf(HE);
const rows = TEXT_SECTIONS.flatMap((section) => section.texts.map((text) => text.path));

test('every text users see has a row in editableTexts.ts', () => {
  const editable = new Set(rows);
  const missing = all.filter(
    (path) => !editable.has(path) && !LEFT_OUT.some(([pattern]) => pattern.test(path))
  );
  assert.deepEqual(missing, [], `Add a row in src/i18n/editableTexts.ts for: ${missing.join(', ')}`);
});

test('every row leads to a text, once', () => {
  assert.deepEqual(rows.filter((path) => !all.includes(path)), []);
  assert.deepEqual(rows.filter((path, i) => rows.indexOf(path) !== i), []);
});

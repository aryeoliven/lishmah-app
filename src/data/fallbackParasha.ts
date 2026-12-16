import type { ParashaCalendarData, VerseData } from '../types';

export const FALLBACK_PARASHA_ID = 'bereshit';

export const FALLBACK_CALENDAR: ParashaCalendarData = {
  parashaId: FALLBACK_PARASHA_ID,
  hebrewName: 'בראשית',
  englishName: 'Bereshit',
  fullRef: 'Genesis 1:1-1:6',
  fetchedAt: 0,
  isFallback: true,
  steps: [
    { stepNumber: 1, refs: ['Genesis 1:1-1:6'], isFridayCluster: false, xpReward: 50 },
    { stepNumber: 2, refs: ['Genesis 1:1-1:6'], isFridayCluster: false, xpReward: 50 },
    { stepNumber: 3, refs: ['Genesis 1:1-1:6'], isFridayCluster: false, xpReward: 50 },
    { stepNumber: 4, refs: ['Genesis 1:1-1:6'], isFridayCluster: false, xpReward: 50 },
    { stepNumber: 5, refs: ['Genesis 1:1-1:6'], isFridayCluster: false, xpReward: 50 },
    { stepNumber: 6, refs: ['Genesis 1:1-1:6'], isFridayCluster: true, xpReward: 65 },
    { stepNumber: 7, refs: ['Genesis 1:1-1:6'], isFridayCluster: true, xpReward: 80 },
  ],
};

interface RawFallbackVerse {
  verseNumber: number;
  hebrewWithTaamim: string;
  onkelosWithTaamim: string;
  rashi: string;
  english: string;
}

const RAW_BEREISHIT_VERSES: RawFallbackVerse[] = [
  {
    verseNumber: 1,
    hebrewWithTaamim: 'בְּרֵאשִׁ֖ית בָּרָ֣א אֱלֹהִ֑ים אֵ֥ת הַשָּׁמַ֖יִם וְאֵ֥ת הָאָֽרֶץ׃',
    onkelosWithTaamim: 'בְּקַדְמִין בְּרָא יְיָ יָת שְׁמַיָּא וְיָת אַרְעָא׃',
    rashi:
      'בְּרֵאשִׁית בָּרָא – אֵין הַמִּקְרָא הַזֶּה אוֹמֵר אֶלָּא דַּרְשֵׁנִי, בִּשְׁבִיל הַתּוֹרָה וּבִשְׁבִיל יִשְׂרָאֵל שֶׁנִּקְרְאוּ רֵאשִׁית.',
    english: 'When God began to create heaven and earth—',
  },
  {
    verseNumber: 2,
    hebrewWithTaamim:
      'וְהָאָ֗רֶץ הָיְתָ֥ה תֹ֙הוּ֙ וָבֹ֔הוּ וְחֹ֖שֶׁךְ עַל־פְּנֵ֣י תְהוֹם֑ וְר֣וּחַ אֱלֹהִ֔ים מְרַחֶ֖פֶת עַל־פְּנֵ֥י הַמָּֽיִם׃',
    onkelosWithTaamim:
      'וְאַרְעָא הֲוָת צָדְיָא וְרֵיקַנְיָא וַחֲשׁוֹכָא פְּרִיס עַל אַפֵּי תְהוֹמָא וְרוּחָא מִן קֳדָם יְיָ מְנַשְּׁבָא עַל אַפֵּי מַיָּא׃',
    rashi:
      'תֹהוּ וָבֹהוּ – תֹּהוּ הוּא לְשׁוֹן תְּמִיהָה וְשִׁמָּמוֹן, שֶׁאָדָם תּוֹהֶה וּמִשְׁתּוֹמֵם עַל בֹּהוּ שֶׁבָּהּ.',
    english:
      'the earth being unformed and void, with darkness over the surface of the deep and a wind from God sweeping over the water—',
  },
  {
    verseNumber: 3,
    hebrewWithTaamim: 'וַיֹּ֥אמֶר אֱלֹהִ֖ים יְהִ֣י א֑וֹר וַֽיְהִי־אֽוֹר׃',
    onkelosWithTaamim: 'וַאֲמַר יְיָ יְהֵי נְהוֹרָא וַהֲוָה נְהוֹרָא׃',
    rashi:
      'יְהִי אוֹר – מְלַמֵּד שֶׁבְּמַאֲמָר קַל וּבְלֹא עָמָל נִבְרָא הָאוֹר.',
    english: 'God said, “Let there be light”; and there was light.',
  },
  {
    verseNumber: 4,
    hebrewWithTaamim:
      'וַיַּ֧רְא אֱלֹהִ֛ים אֶת־הָא֖וֹר כִּי־ט֑וֹב וַיַּבְדֵּ֣ל אֱלֹהִ֔ים בֵּ֥ין הָא֖וֹר וּבֵ֥ין הַחֹֽשֶׁךְ׃',
    onkelosWithTaamim:
      'וַחֲזָא יְיָ יָת נְהוֹרָא אֲרֵי טָב וְאַפְרֵשׁ יְיָ בֵּין נְהוֹרָא וּבֵין חֲשׁוֹכָא׃',
    rashi:
      'וַיַּבְדֵּל אֱלֹהִים – רָאָה שֶׁאֵין נָאֶה שֶׁיִּשְׁתַּמְּשׁוּ הָאוֹר וְהַחֹשֶׁךְ בְּעִרְבּוּבְיָא, וְקָבַע לָזֶה תְּחוּמוֹ בַּיּוֹם וְלָזֶה תְּחוּמוֹ בַּלַּיְלָה.',
    english:
      'God saw that the light was good, and God separated the light from the darkness.',
  },
  {
    verseNumber: 5,
    hebrewWithTaamim:
      'וַיִּקְרָ֨א אֱלֹהִ֤ים ׀ לָאוֹר֙ י֔וֹם וְלַחֹ֖שֶׁךְ קָ֣רָא לָ֑יְלָה וַֽיְהִי־עֶ֥רֶב וַֽיְהִי־בֹ֖קֶר י֥וֹם אֶחָֽד׃',
    onkelosWithTaamim:
      'וּקְרָא יְיָ לִנְהוֹרָא יְמָמָא וְלַחֲשׁוֹכָא קְרָא לֵילְיָא וַהֲוָה רְמַשׁ וַהֲוָה צְפַר יוֹם חַד׃',
    rashi:
      'יוֹם אֶחָד – לְפִי סֵדֶר לְשׁוֹן הַפָּרָשָׁה הָיָה לוֹ לִכְתֹּב יוֹם רִאשׁוֹן, אֶלָּא שֶׁהָיָה הַקָּדוֹשׁ בָּרוּךְ הוּא יָחִיד בְּעוֹלָמוֹ.',
    english:
      'God called the light Day, and the darkness He called Night. And there was evening and there was morning, a first day.',
  },
  {
    verseNumber: 6,
    hebrewWithTaamim:
      'וַיֹּ֣אמֶר אֱלֹהִ֔ים יְהִ֥י רָקִ֖יעַ בְּת֣וֹךְ הַמָּ֑יִם וִיהִ֣י מַבְדִּ֔יל בֵּ֥ין מַ֖יִם לָמָֽיִם׃',
    onkelosWithTaamim:
      'וַאֲמַר יְיָ יְהֵי רְקִיעָא בִּמְצַע מַיָּא וִיהֵי מַפְרֵשׁ בֵּין מַיָּא לְמַיָּא׃',
    rashi:
      'יְהִי רָקִיעַ – יֶחֱזַק הָרָקִיעַ, שֶׁאַף עַל פִּי שֶׁנִּבְרְאוּ שָׁמַיִם בְּיוֹם רִאשׁוֹן, עֲדַיִן לַחִים הָיוּ וְקָרְשׁוּ בְּיוֹם שֵׁנִי.',
    english:
      'God said, “Let there be an expanse in the midst of the water, that it may separate water from water.”',
  },
];

export function stripTaamim(text: string): string {
  return text
    .replace(/[\u0591-\u05AF\u05C0\u05C4\u05C5]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function getFallbackVerses(): VerseData[] {
  return RAW_BEREISHIT_VERSES.map((v, idx) => ({
    id: `1:${v.verseNumber}`,
    chapter: 1,
    verseNumber: v.verseNumber,
    indexInStep: idx,
    hebrewWithTaamim: v.hebrewWithTaamim,
    hebrewClean: stripTaamim(v.hebrewWithTaamim),
    onkelosWithTaamim: v.onkelosWithTaamim,
    onkelosClean: stripTaamim(v.onkelosWithTaamim),
    rashi: stripTaamim(v.rashi),
    english: v.english,
  }));
}

/**
 * The notifications themselves. Both the app (HE.reminders.push, where admins edit them) and the
 * send-reminders function read this file, so it imports nothing. {tokens} are filled when sending.
 * supabase/functions/send-reminders/choose.ts decides which one fits.
 */
export const PUSH_TEXTS = {
  // A regular day
  daily: { title: 'הזמן ללימוד היומי', body: '{יום} של פרשת {פרשה} מחכה לך. כמה דקות, ועוד מדרגה מאחוריך.' },
  worldToCome: {
    title: 'הזמן ללימוד היומי',
    body: '״כל השונה הלכות בכל יום, מובטח לו שהוא בן העולם הבא״. ובעולם הזה זה לוקח כמה דקות.',
  },
  fixedTimes: { title: 'קבעת עיתים לתורה?', body: 'קבעת. וזו בדיוק השעה.' },
  fixed: { title: '״עשה תורתך קבע״', body: 'הקבוע שלך מתחיל עכשיו, עם פרשת {פרשה}.' },
  whenFree: { title: '״אל תאמר לכשאפנה אשנה״', body: 'שמא לא תפנה. עכשיו דווקא יש כמה דקות.' },

  // Good moments
  first: { title: 'קבענו, אז באנו', body: '{יום} של פרשת {פרשה} כבר פתוח. מתחילים?' },
  streak: { title: '{מספר} ימים ברצף', body: 'יפה לך. הלימוד של היום מוסיף עוד אחד.' },
  newParasha: { title: 'פרשה חדשה מתחילה', body: 'השבוע לומדים את פרשת {פרשה}. ראשון כבר פתוח.' },
  almost: { title: 'עוד קצת והפרשה שלך', body: 'נשאר רק {יום}, וסיימת את פרשת {פרשה}.' },
  group: { title: 'החבורה כבר על ההר', body: '{מספר} מהחבורה שלך למדו היום. חסר רק הלימוד שלך.' },

  // A day or two without study
  allGood: { title: 'הכול בסדר?', body: 'סתם שואלים. אתמול לא באת, ולא אמרת כלום.' },
  ifNotNow: { title: '״ואם לא עכשיו, אימתי?״', body: 'הלל שאל את זה לפני אלפיים שנה. אנחנו שואלים רק מאתמול.' },
  inHand: { title: 'הרי הטלפון כבר ביד', body: 'אז לפני שממשיכים לגלול, אולי עלייה אחת?' },

  // Three to six days
  onkelos: { title: 'אונקלוס שאל עליך', body: 'אמרנו לו שבטח עמוס לך השבוע. הוא אמר ״בטח, בטח״, ושתק.' },
  notHurt: { title: 'לא, לא נעלבנו', body: 'מה זה כמה ימים. פרשת {פרשה} יושבת פה לבד ומחכה, אבל הכול בסדר.' },
  whereAreYou: { title: '״איכה?״', body: 'זה הדבר הראשון שאלוהים שאל את האדם. אז מותר גם לנו: לאן נעלמת?' },
  notToFinish: { title: '״לא עליך המלאכה לגמור״', body: 'אף אחד לא ביקש לגמור. אבל עלייה אחת? כמה דקות?' },
  knocking: { title: '״קול דודי דופק״', body: 'טוב, זאת רק התראה. אבל היא דופקת כבר כמה ימים, ולא פותחים לה.' },

  // A week and more, once a week
  eaten: { title: 'אכלת משהו?', body: 'יופי. עכשיו עלייה אחת קטנה, ואנחנו רגועים.' },
  longTime: { title: 'כבר מזמן לא שמענו ממך', body: 'לא מתלוננים, חס וחלילה. רק שיהיה ידוע שפרשת {פרשה} שואלת עליך.' },
  savedPlace: { title: 'שמרנו לך מקום על ההר', body: 'אנשים שואלים אם הוא פנוי. אמרנו שתכף באים.' },
  past: { title: 'מה שהיה היה', body: 'לא צריך להשלים כלום. מתחילים מהיום, ולא מזכירים את זה יותר.' },

  // A month: the last one
  last: { title: 'טוב, לא נציק יותר', body: 'לא נעלבנו, באמת. כשבא לך לחזור, ההר לא הולך לשום מקום.' },

  // Whoever chose once a week
  weekly: { title: 'הזמן ללימוד השבועי', body: 'פרשת {פרשה} מחכה לך, מראשון ועד שביעי.' },
  weeklyQuote: {
    title: 'הזמן ללימוד השבועי',
    body: '״כל המשלים פרשיותיו עם הציבור, מאריכין לו ימיו ושנותיו״. פרשת {פרשה} מוכנה.',
  },
  weeklyMissed: { title: 'שבוע חדש, פרשה חדשה', body: 'לא נורא שהקודמת חיכתה. הפעם לומדים את פרשת {פרשה}.' },
};

export type PushTextId = keyof typeof PUSH_TEXTS;

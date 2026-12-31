/**
 * The notifications themselves. Both the app (HE.reminders.push, where admins edit them) and the
 * send-reminders function read this file, so it imports nothing. {tokens} are filled when sending.
 * Titles are one or two words, up to 10 letters: on newer Android phones the title shares its line
 * with the site's address and the hour. The point comes early in the body, which is cut too.
 * supabase/functions/send-reminders/choose.ts decides which one fits.
 */
export const PUSH_TEXTS = {
  // A regular day
  daily: { title: 'זמן ללמוד', body: '{יום} של פרשת {פרשה} מחכה לך. כמה דקות, ועוד מדרגה מאחוריך.' },
  worldToCome: {
    title: 'זמן ללמוד',
    body: '״כל השונה הלכות בכל יום, מובטח לו שהוא בן העולם הבא״. ובעולם הזה זה לוקח כמה דקות.',
  },
  fixedTimes: { title: 'זו השעה', body: 'קבעת עיתים לתורה? קבעת. אז הנה, הגיע הזמן.' },
  fixed: { title: 'זה הזמן', body: '״עשה תורתך קבע״. הקבוע שלך מתחיל עכשיו, עם פרשת {פרשה}.' },
  whenFree: { title: 'יש דקה?', body: '״אל תאמר לכשאפנה אשנה, שמא לא תפנה״. עכשיו דווקא יש כמה דקות.' },

  // Good moments
  first: { title: 'קבענו', body: 'אז באנו. {יום} של פרשת {פרשה} כבר פתוח. מתחילים?' },
  streak: { title: 'יפה לך!', body: '{מספר} ימים ברצף. הלימוד של היום מוסיף עוד אחד.' },
  newParasha: { title: 'מתחילים', body: 'פרשה חדשה! השבוע לומדים את פרשת {פרשה}. ראשון כבר פתוח.' },
  almost: { title: 'כמעט שם', body: 'נשאר רק {יום}, וסיימת את פרשת {פרשה}.' },
  group: { title: 'בלעדיך?', body: '{מספר} מהחבורה שלך כבר למדו היום. חסר רק הלימוד שלך.' },

  // A day or two without study
  allGood: { title: 'הכול טוב?', body: 'סתם שואלים. אתמול לא באת, ולא אמרת כלום.' },
  ifNotNow: { title: 'הלל שואל', body: '״ואם לא עכשיו, אימתי?״ הוא שואל כבר אלפיים שנה. אנחנו רק מאתמול.' },
  inHand: { title: 'כבר ביד', body: 'הטלפון, כן? אז לפני שממשיכים לגלול, אולי עלייה אחת?' },

  // Three to six days
  onkelos: { title: 'אונקלוס', body: 'שאל עליך. אמרנו לו שבטח עמוס לך. הוא אמר ״בטח, בטח״, ושתק.' },
  notHurt: { title: 'לא נעלבנו', body: 'מה זה כמה ימים. פרשת {פרשה} יושבת פה לבד ומחכה, אבל הכול בסדר.' },
  whereAreYou: { title: '״איכה?״', body: 'זה הדבר הראשון שאלוהים שאל את האדם. אז מותר גם לנו: לאן נעלמת?' },
  notToFinish: { title: 'רק אחת', body: '״לא עליך המלאכה לגמור״. אף אחד לא ביקש לגמור. אבל עלייה אחת?' },
  knocking: { title: 'טוק טוק', body: '״קול דודי דופק״. טוב, זאת רק התראה. אבל כבר כמה ימים לא פותחים לה.' },

  // A week and more, once a week
  eaten: { title: 'אכלת?', body: 'יופי. עכשיו עלייה אחת קטנה, ואנחנו רגועים.' },
  longTime: { title: 'מה איתך?', body: 'מזמן לא שמענו ממך. לא מתלוננים, חס וחלילה. רק שפרשת {פרשה} שואלת.' },
  savedPlace: { title: 'שמרנו לך', body: 'מקום על ההר. אנשים שואלים אם הוא פנוי. אמרנו שתכף באים.' },
  past: { title: 'מה שהיה', body: 'היה. לא צריך להשלים כלום. מתחילים מהיום, ולא מזכירים את זה יותר.' },

  // A month: the last one
  last: { title: 'טוב, הבנו', body: 'לא נציק יותר. לא נעלבנו, באמת. כשבא לך לחזור, ההר לא הולך לשום מקום.' },

  // Whoever chose once a week
  weekly: { title: 'זמן ללמוד', body: 'פרשת {פרשה} מחכה לך, מראשון ועד שביעי.' },
  weeklyQuote: {
    title: 'זמן ללמוד',
    body: '״כל המשלים פרשיותיו עם הציבור, מאריכין לו ימיו ושנותיו״. פרשת {פרשה} מוכנה.',
  },
  weeklyMissed: {
    title: 'שבוע חדש',
    body: 'וגם פרשה חדשה. לא נורא שהקודמת חיכתה. הפעם לומדים את פרשת {פרשה}.',
  },
};

export type PushTextId = keyof typeof PUSH_TEXTS;

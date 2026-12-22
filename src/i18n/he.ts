import type { ShopCategory, ShopPrizeId } from '../data/shopPrizes';
import type {
  CuratedQuestionType,
  FeedbackScreen,
  UsageDevice,
  UsageFrequency,
  UsageSource,
  StepNumber,
  TranslationMode,
} from '../types';
import { toHebrewNumeral } from '../utils/hebrewNum';

export { toHebrewNumeral };

export const HE = {
  brand: 'לשמה',
  brandHomeAria: 'לדף הבית',
  tagline: 'שניים מקרא ואחד תרגום · מסע יומי',

  setupNotice: {
    badge: 'הגדרת סביבה',
    title: 'חיבור הענן ממתין להגדרה',
    body: 'הוסף קובץ .env עם VITE_SUPABASE_URL ו-VITE_SUPABASE_ANON_KEY (לפי .env.example) כדי להפעיל התחברות וסנכרון ענן.',
    continueLocalBtn: 'המשך במצב מקומי',
  },

  auth: {
    invitedPill: 'הוזמנת להצטרף לחבורה · התחבר להמשך',
    signInTab: 'התחברות',
    signUpTab: 'הרשמה',
    displayNameLabel: 'שם תצוגה',
    displayNamePlaceholder: 'איך נקרא לך?',
    emailLabel: 'אימייל',
    emailPlaceholder: 'name@example.com',
    passwordLabel: 'סיסמה',
    passwordPlaceholder: 'לפחות 6 תווים',
    newPasswordLabel: 'סיסמה חדשה',
    forgotPasswordLink: 'שכחתי סיסמה?',
    backToSignInLink: 'חזרה להתחברות',
    forgotTitle: 'איפוס סיסמה',
    forgotSubtitle: 'נשלח קישור לאיפוס סיסמה אל כתובת המייל שלך.',
    recoveryTitle: 'בחר סיסמה חדשה',
    recoverySubtitle: 'הזן סיסמה חדשה כדי להשלים את השחזור ולהמשיך למסלול.',
    signInBtn: 'כניסה למסלול',
    signUpBtn: 'יצירת חשבון',
    sendResetBtn: 'שלח קישור לאיפוס',
    updatePasswordBtn: 'עדכן סיסמה והמשך',
    loadingBtn: 'מבצע פעולה...',
    resetEmailSent: 'נשלח קישור לאיפוס סיסמה לתיבת המייל שלך.',
    confirmEmailSent: 'נשלח מייל אימות. אשר את המייל כדי להתחבר.',
    passwordUpdated: 'הסיסמה עודכנה בהצלחה.',
    errors: {
      missingConsent: 'כדי להירשם צריך לאשר את תנאי השימוש ואת מדיניות הפרטיות.',
      missingDisplayName: 'נא להזין שם תצוגה.',
      invalidEmail: 'נא להזין כתובת אימייל תקינה.',
      weakPassword: 'הסיסמה חייבת להכיל לפחות 6 תווים.',
      invalidCredentials: 'פרטי ההתחברות שגויים. בדוק את המייל והסיסמה.',
      alreadyRegistered: 'כתובת המייל כבר רשומה במערכת.',
      emailNotConfirmed: 'כתובת המייל טרם אומתה. בדוק את תיבת הדואר.',
      rateLimit: 'בוצעו יותר מדי ניסיונות. המתן מעט ונסה שוב.',
      samePassword: 'הסיסמה החדשה חייבת להיות שונה מהסיסמה הקודמת.',
      generic: 'אירעה שגיאת תקשורת. נסה שוב בעוד רגע.',
    },
  },

  account: {
    buttonAria: 'פרופיל וחשבון',
    defaultReaderName: 'לומד אורח',
    localModeTag: 'מצב מקומי',
    changeAvatarBtn: 'החלף תמונה',
    uploadingAvatarBtn: 'מעלה...',
    removeAvatarBtn: 'הסר תמונה',
    avatarUploadError: 'העלאת התמונה נכשלה.',
    flamesWalletLabel: 'להבות',
    streakWalletLabel: 'רצף',
    pearlsWalletLabel: 'מרגליות',
    installAppBtn: 'התקן למסך הבית',
    installIosHint: 'להתקנה באייפון: לחץ שיתוף ← הוסף למסך הבית',
    soundAndMusicLabel: 'צלילים ומוזיקה',
    musicLabel: 'מוזיקת רקע',
    sfxLabel: 'צלילי ממשק',
    soundOnLabel: 'פעיל',
    soundOffLabel: 'כבוי',
    signOutBtn: 'התנתק',
  },

  stats: {
    streakAria: 'רצף התמדה',
    pearlsAria: 'קופת המרגליות',
    audioControlsAria: 'הגדרות שמע ומוזיקה',
    soundMuteAria: 'השתק צלילים ומוזיקה',
    soundUnmuteAria: 'הפעל צלילים ומוזיקה',
    musicToggleLabel: 'מוזיקת רקע',
    sfxToggleLabel: 'צלילי ממשק',
    currentStreakLine: (streak: number) => `רצף התמדה: ${streak} ימים`,
    longestStreakBadge: (longest: number) => `שיא: ${longest}`,
    flamesWalletLine: (flames: number) => `להבות בקופה: ${flames}`,
    streakPopoverDesc: 'נצברות בכל יום שלומדים ברצף · שבת שומרת על הרצף',
    pearlsPopoverTitle: (pearls: number) => `קופת המרגליות: ${pearls}`,
    pearlsPopoverDesc:
      'נצברות בסיום עליות, בחידון ובפתיחת אוצר הפרשה.',
  },

  banner: {
    parashaPrefix: 'פרשת',
    openArchiveAria: 'בחירת פרשה מארכיון פרשות קודמות',
    pastParashaBadge: 'פרשה קודמת',
    returnToCurrentWeekBtn: 'חזור לפרשת השבוע',
    fallbackBadge: 'מצב לא מקוון',
    loadingParasha: 'טוען פרשה...',
  },

  archive: {
    title: 'ארכיון פרשות קודמות',
    subtitle: 'השלמת פרשות משבועות קודמים',
    closeAria: 'סגירת ארכיון',
    thisWeekBadge: 'השבוע',
    chestClaimedAria: 'אוצר הפרשה נאסף',
    loadingInitial: 'טוען פרשות קודמות...',
    loadMoreBtn: 'טען עוד פרשות',
    loadingMoreBtn: 'טוען...',
    noMoreParashiot: 'הגעת לסוף הארכיון הזמין',
  },

  steps: {
    todayPointer: 'הלימוד של היום',
    fridayClusterLabel: 'מדרגת ערב שבת',
    unlocksTomorrow: 'נפתח מחר',
    unlocksOnDay: (dayName: string) => `נפתח ביום ${dayName}`,
    aliyot: {
      1: {
        label: 'ראשון',
        unlockDayName: 'ראשון',
        shortNum: 'א',
      },
      2: {
        label: 'שני',
        unlockDayName: 'שני',
        shortNum: 'ב',
      },
      3: {
        label: 'שלישי',
        unlockDayName: 'שלישי',
        shortNum: 'ג',
      },
      4: {
        label: 'רביעי',
        unlockDayName: 'רביעי',
        shortNum: 'ד',
      },
      5: {
        label: 'חמישי',
        unlockDayName: 'חמישי',
        shortNum: 'ה',
      },
      6: {
        label: 'שישי',
        unlockDayName: 'שישי',
        shortNum: 'ו',
      },
      7: {
        label: 'שביעי',
        unlockDayName: 'שישי',
        shortNum: 'ז',
      },
    } as Record<
      StepNumber,
      { label: string; unlockDayName: string; shortNum: string }
    >,
    treasureTitle: 'אוצר הפרשה שלי',
    treasureLockedPopoverBody: (bonusPearls: number) =>
      `בסיום כל 7 העליות של הפרשה תפתח את התיבה ותזכה ב-${bonusPearls} מרגליות בונוס! בהצלחה!`,
    treasurePopoverCloseBtn: 'סגור',
    treasurePopoverCloseAria: 'סגירת חלון אוצר הפרשה',
    treasureTapCallout: 'לחץ לפתיחת אוצר הפרשה',
    treasureUnlockedStatus: 'אוצר הפרשה נאסף',
  },

  nav: {
    path: 'מסלול',
    group: 'חבורה',
    shop: 'חנות',
  },

  invite: {
    openBtn: (pearls: number) => `הזמינו חברים והרוויחו ${pearls} מרגליות`,
    title: 'והעמידו תלמידים הרבה',
    body: 'איזה כיף שבא לכם להפיץ תורה!',
    reward: (pearls: number) => `${pearls} מרגליות על כל חבר שמצטרף`,
    targetLabel: 'לאן להזמין',
    targets: { group: 'לחבורה שלי', app: 'רק ללשמה' },
    whatsappBtn: 'הזמנה בוואטסאפ',
    copyLinkBtn: 'העתקת קישור',
    copiedBtn: 'הקישור הועתק',
    copyFailed: 'ההעתקה לא הצליחה. אפשר לסמן את הקישור ולהעתיק:',
    whatsappText: (url: string) =>
      `בא לך ללמוד איתי שניים מקרא ואחד תרגום? בלשמה לומדים קצת בכל יום, ועד שבת מסיימים את הפרשה.\n${url}`,
    closeBtn: 'סגירה',
    joinedNotice: (names: string[]) =>
      names.length === 1
        ? `${names[0]} כבר בלשמה, בזכותך!`
        : `${names.length} חברים כבר בלשמה, בזכותך!`,
    joinedPearls: (pearls: number) => `\u2066+${pearls}\u2069 מרגליות`,
    dismissAria: 'סגירת ההודעה',
  },

  feedback: {
    openBtn: 'הערות, בקשות ותלונות',
    title: 'יש לך מה להגיד?',
    subtitle:
      'מתי לאחרונה יצא לך לקיים ״הוכח תוכיח״? יאללה, בלי לרחם: מה מפריע לך באפליקציה, ומה דווקא אהבת? ככה עוזרים לנו להשתפר.',
    messageLabel: 'הפידבק שלך',
    placeholder: 'אפשר לכתוב כאן הכול',
    sendBtn: 'שליחה',
    sendingBtn: 'שולחים...',
    sentTitle: 'תודה, קיבלנו!',
    sentBody: '״מכל מלמדיי השכלתי״, וגם ממך.',
    errorBody: 'השליחה לא הצליחה. הטקסט שמור כאן, אפשר לנסות שוב.',
    closeBtn: 'סגירה',
  },

  about: {
    openBtn: 'אודות',
    title: 'מי אנחנו?',
    body: 'חיפשנו דרך כיפית ללמוד, ובסוף פשוט בנינו אחת. אנחנו שירה ואריה, צמד למדנים ותלמידי חכמים דגולים (לפי עדות עצמנו), שאוהבים לערבב קודש בחול: שניים מקרא ואחד תרגום, עם מרגליות, להבות וענן אחד חמוד. לומדים קצת בכל יום, לבד או בחבורה, ועד שבת הפרשה שלמה. ואם התחלתם רק בשביל המרגליות, לא נורא: ״מתוך שלא לשמה, בא לשמה״.',
    linksLabel: 'מסמכים',
    closeBtn: 'סגירה',
  },

  legal: {
    /** Also saved with each sign-up, as the version the user accepted */
    updatedDate: '22.12.2026',
    updated: (date: string) => `עודכן ב-${date}`,
    consentBefore: 'קראתי ואני מאשר/ת את',
    consentAnd: 'ואת',
    backBtn: 'חזרה',
    contactTitle: 'יצירת קשר',
    /** Shown in every document. Empty: only the in-app form is offered. */
    contactEmail: 'lishmaapp@gmail.com',
    contactForm:
      'אפשר לכתוב לנו מתוך האפליקציה: תפריט הפרופיל, ״הערות, בקשות ותלונות״.',
    contactByEmail: 'אפשר גם במייל:',
    docs: {
      terms: {
        title: 'תנאי שימוש',
        sections: [
          {
            heading: 'על השירות',
            body: [
              '״לשמה״ היא אפליקציה חינמית ללימוד יומי של שניים מקרא ואחד תרגום, לבד או בחבורה. היא בשלב ניסיוני, ולכן ייתכנו בה תקלות ושינויים.',
              'התנאים האלה הם ההסכם בינינו לבין מי שמשתמש באפליקציה. מי שלא מסכים להם מתבקש לא להשתמש בה. מי שעוד לא מלאו לו 18 צריך אישור של הורה או אפוטרופוס כדי להירשם.',
            ],
          },
          {
            heading: 'החשבון שלך',
            body: [
              'בהרשמה צריך למסור כתובת מייל נכונה ולשמור על הסיסמה. החשבון אישי, ומה שנעשה בו הוא באחריות בעל החשבון. אפשר להפסיק להשתמש בכל רגע, ולבקש מאיתנו למחוק את החשבון.',
            ],
          },
          {
            heading: 'טעויות בתוכן',
            body: [
              'אנחנו משתדלים לדייק, אבל ייתכנו טעויות, השמטות או אי דיוקים בכל תוכן באפליקציה: בפסוקים, בניקוד ובטעמים, בתרגומים ובפירושים, בחלוקה לעליות, בשאלות ובתשובות, בתאריכים ובחישוב ההתקדמות.',
              'האפליקציה היא כלי עזר ללימוד. היא לא מקור לפסיקת הלכה, ולא תחליף לספר מוגה, לרב או למורה. לפני שמסתמכים על תוכן מהאפליקציה כדאי לבדוק אותו במקור.',
              'מצאת טעות? נשמח שתכתבו לנו, ונשתדל לתקן.',
            ],
          },
          {
            heading: 'מה שכותבים ומעלים',
            body: [
              'הפתקים, השמות והתמונות שמעלים נשארים של מי שהעלה אותם, והאחריות עליהם היא שלו. ההעלאה מרשה לנו לשמור אותם ולהציג אותם באפליקציה, למשל לחברי החבורה. אנחנו לא בודקים תוכן כזה מראש, והוא לא מבטא את דעתנו.',
              'אין להעלות תוכן פוגעני, משמיץ, לא חוקי או כזה שמפר זכויות או פרטיות של אחרים. אין לנסות לפרוץ לאפליקציה או להפריע לפעילותה.',
              'ראית תוכן פוגע, או תוכן שמפר זכויות שלך? כתבו לנו ונבדוק את זה בהקדם. אפשר שנסיר תוכן או נחסום חשבון שמפר את התנאים.',
            ],
          },
          {
            heading: 'מרגליות ופרסים',
            body: [
              'המרגליות, הרצפים והאוצרות הם חלק מהמשחק. אין להם ערך כספי, ואי אפשר להמיר אותם בכסף או להעביר אותם. אפשר שנשנה את הכללים שלהם, ושמרגליות יאבדו בגלל תקלה.',
              'החנות עוד לא פתוחה. הפרסים מוצגים בה רק כדי לתת טעימה, ואי אפשר לקנות או לממש אותם. הפרסים, המחירים, הפרטים והמלאי יכולים להשתנות, ואין בהצגה שלהם התחייבות שהחנות תיפתח או שפרס מסוים יהיה זמין.',
              'שמות של עסקים ומותגים בחנות שייכים לבעליהם. האזכור שלהם לא אומר שיש בינינו שיתוף פעולה, או שהם אחראים לאפליקציה.',
            ],
          },
          {
            heading: 'הטקסטים והזכויות',
            body: [
              'הטקסטים מגיעים מאתר ספריא (Sefaria), וכל טקסט כפוף לרישיון שלו. נוסח המקרא: ״מקרא על פי המסורה״, מתוך ויקיטקסט, ברישיון CC BY-SA. תרגום אונקלוס: Sifsei Chachomim Chumash, בהוצאת Metsudah Publications, 2009, ברישיון CC BY-NC. התרגום לאנגלית: The JPS Tanakh: Gender-Sensitive Edition, בהוצאת Jewish Publication Society, ברישיון CC BY-NC. רישיון CC BY-NC מתיר שימוש לא מסחרי בלבד. רש״י: מהדורת רוזנבאום וזילברמן, 1929–1934, נחלת הכלל. הטקסטים מוצגים בעיבוד קל, למשל בלי טעמים או סימני עיצוב. נוסחי הרישיונות: creativecommons.org. גופן הפסוקים: Keter YG, ברישיון GPL. ספריא ובעלי הזכויות האחרים לא קשורים לאפליקציה ולא אחראים לה.',
              'העיצוב, האיורים והתכנים שיצרנו שייכים לנו, ואין להעתיק אותם בלי רשות.',
            ],
          },
          {
            heading: 'שירותים של אחרים',
            body: [
              'האפליקציה נעזרת בשירותים שאנחנו לא מפעילים, כמו ספריא, Supabase, Netlify ו-WhatsApp. אנחנו לא אחראים לתקלות, לתוכן או לכללים שלהם.',
            ],
          },
          {
            heading: 'אחריות',
            body: [
              'האפליקציה ניתנת בחינם וכמו שהיא (AS IS), בלי התחייבות שתהיה זמינה, מדויקת או נקייה מתקלות, או שתתאים לצורך מסוים. השימוש בה הוא באחריות מי שמשתמש.',
              'ככל שהחוק מאפשר, לא נהיה אחראים לנזק ישיר או עקיף שנגרם מהשימוש באפליקציה, מחוסר האפשרות להשתמש בה, מטעות בתוכן, מתוכן של משתמשים אחרים או מאובדן של נתונים, כמו התקדמות, פתקים ומרגליות.',
              'אין בתנאים האלה כדי לשלול אחריות או זכות שאי אפשר לוותר עליהן לפי החוק.',
            ],
          },
          {
            heading: 'שינויים ודין',
            body: [
              'אפשר שנעדכן את התנאים, נשנה את האפליקציה או נפסיק אותה. על שינוי מהותי בתנאים נודיע באפליקציה, והוא יחול מכאן ואילך. תאריך העדכון מופיע בראש המסמך.',
              'על התנאים חל הדין הישראלי. אם בית משפט יקבע שחלק מהם לא תקף, שאר התנאים יישארו בתוקף.',
            ],
          },
        ],
      },
      privacy: {
        title: 'מדיניות פרטיות',
        sections: [
          {
            heading: 'מי אחראי על המידע',
            body: [
              'האחראים על המידע הם שירה ואריה, יוצרי ״לשמה״. דרכי הקשר מופיעות בסוף המסמך.',
            ],
          },
          {
            heading: 'איזה מידע נשמר',
            body: [
              'פרטי חשבון: כתובת מייל, שם תצוגה, סיסמה בצורה מוצפנת, תמונת פרופיל אם העלית, והאישור שנתת למסמכים בהרשמה.',
              'לימוד: העליות שהושלמו, תוצאות השאלות, רצפים ומרגליות.',
              'חבורה: החבורה שלך, הפתקים והלייקים, השכוייח ששלחת וקיבלת.',
              'שימוש: באילו ימים נפתחה האפליקציה וכמה פעמים, סוג המכשיר, האם האפליקציה מותקנת, איך הגעת אלינו, ופתיחה של מסך האודות.',
              'חנות: כמה פעמים בכל יום פתחת את החנות, פרס מסוים או סוג של פרסים. אם ביקשת עדכון במייל על פתיחת החנות, נשמר גם שביקשת ומתי.',
              'הזמנות: מי הזמין אותך, כמה הזמנות שיתפת, מי הצטרף דרכך וכמה מרגליות קיבלת על זה. אנחנו לא יודעים למי שלחת את ההזמנה.',
              'פידבק: מה שכתבת, מאיזה מסך, ותמונת מצב של נתוני השימוש שלך באותו רגע.',
              'התחברות: מערכת ההתחברות של Supabase שומרת גם כתובת IP וסוג דפדפן, לצורכי אבטחה.',
            ],
          },
          {
            heading: 'למה אנחנו צריכים אותו',
            body: [
              'כדי להפעיל את החשבון, לשמור את ההתקדמות, להציג את החבורה, להבין איך משתמשים באפליקציה ולשפר אותה, ולטפל בפניות. אנחנו לא מוכרים מידע ולא משתמשים בו לפרסום.',
              'הנתונים על החנות עוזרים לנו להבין אילו פרסים מעניינים. מייל על פתיחת החנות נשלח רק למי שביקש, לכתובת של החשבון. אנחנו שולחים אותו בעצמנו, מתיבת המייל שלנו. אפשר לבטל בכל רגע, באותו מקום בחנות.',
              'אין חובה בחוק למסור לנו מידע, והכול תלוי ברצונך. בלי מייל, שם וסיסמה אי אפשר לפתוח חשבון. התמונה, הפתקים והפידבק הם לבחירתך.',
              'שימוש באפליקציה ללימוד תורה עשוי ללמד משהו על אמונה או על אורח חיים, ולכן אנחנו מתייחסים לכל המידע כאל מידע רגיש. אנחנו לא שואלים על זה, ולא מנסים להסיק מזה דבר.',
            ],
          },
          {
            heading: 'מי רואה את המידע',
            body: [
              'חברי החבורה שלך רואים את השם, התמונה, ההתקדמות, הפתקים והלייקים שלך. אם הצטרפת דרך הזמנה, מי שהזמין אותך רואה שהצטרפת ואת שם התצוגה שלך. מנהלי האפליקציה רואים את כל המידע שמפורט כאן, חוץ מהסיסמה. תמונת הפרופיל נשמרת בכתובת אינטרנט פתוחה, ומי שיש לו את הקישור אליה יכול לראות אותה.',
              'ספקים שמפעילים בשבילנו את האפליקציה: Supabase, ששומרת את הנתונים בשרתים בגרמניה, ו-Netlify, שמאחסנת את האתר. הטקסטים נטענים מספריא והגופנים מ-Google. כמו בכל אתר, הספקים האלה מקבלים פרטים טכניים כמו כתובת IP. חלק מהם פועלים מחוץ לישראל, ולכן המידע נשמר ומעובד גם מחוץ לישראל.',
              'נמסור מידע לגורם אחר רק אם החוק יחייב אותנו.',
            ],
          },
          {
            heading: 'מה נשמר במכשיר',
            body: [
              'הדפדפן שומר את ההתחברות, ההתקדמות, ההגדרות, הטקסטים שכבר נטענו ואיך הגעת אלינו, כדי שהאפליקציה תעבוד מהר ונדע מי הזמין אותך. אין אצלנו עוגיות פרסום או מעקב של חברות אחרות.',
            ],
          },
          {
            heading: 'הזכויות שלך',
            body: [
              'אפשר לבקש לראות את המידע שנשמר עליך ולתקן אותו. אפשר גם לבקש למחוק את החשבון ואת המידע שלו. פונים אלינו באחת הדרכים שבסוף המסמך.',
              'המידע נשמר כל עוד החשבון קיים.',
            ],
          },
          {
            heading: 'ילדים ובני נוער',
            body: [
              'מי שעוד לא מלאו לו 18 צריך אישור של הורה או אפוטרופוס כדי להירשם. הורה שרוצה לראות את המידע של ילדו או למחוק אותו יכול לפנות אלינו.',
            ],
          },
          {
            heading: 'אבטחה ושינויים',
            body: [
              'המידע עובר בחיבור מוצפן, והגישה אליו מוגבלת בהרשאות. אף מערכת אינה חסינה לגמרי, ולכן אי אפשר להבטיח שלעולם לא תהיה תקלה או דליפה. אם יקרה אירוע חמור, נפעל לפי החוק. אם נשנה את המדיניות, נעדכן את התאריך שבראש המסמך, ועל שינוי מהותי נודיע באפליקציה.',
            ],
          },
        ],
      },
      accessibility: {
        title: 'הצהרת נגישות',
        sections: [
          {
            heading: 'המטרה שלנו',
            body: [
              'חשוב לנו שכל אחד ואחת יוכלו ללמוד כאן, גם עם מוגבלות.',
            ],
          },
          {
            heading: 'מה כבר יש',
            body: [
              'אפשר לשנות את גודל הפסוק ולהסתיר את טעמי המקרא, בהגדרות של מסך הלימוד.',
              'אפשר להגדיל את התצוגה בדפדפן.',
              'אפשר לעבור בין פסוקים גם בחיצי המקלדת, בלי החלקה.',
              'יש תיאורים לקוראי מסך בכפתורים, וחלק מהאנימציות נעצרות כשהמכשיר מוגדר להפחתת תנועה.',
            ],
          },
          {
            heading: 'מה עוד חסר',
            body: [
              'האפליקציה עוד לא עברה בדיקת נגישות מקצועית לפי התקן הישראלי 5568, וייתכן שחלקים בה עדיין לא נגישים. אנחנו ממשיכים לשפר.',
            ],
          },
          {
            heading: 'נתקלת בבעיה?',
            body: [
              'נשמח שתכתבו לנו באיזה מסך זה קרה, מה ניסיתם לעשות, ובאיזה מכשיר וטכנולוגיה מסייעת השתמשתם. ננסה לתקן, או לעזור בדרך אחרת.',
            ],
          },
        ],
      },
    },
  },

  shop: {
    updatePill: 'נעדכן אותך כשהחנות תיפתח',
    title: 'מתוך שלא לשמה, בא לשמה',
    subtitle:
      'אז למה לא להרוויח בדרך? לומדים, אוספים מרגליות וקונים בהן פרסים.',
    filterAria: 'סוגי פרסים',
    categories: {
      all: 'הכול',
      workshops: 'סדנאות',
      deals: 'הנחות',
      shabbat: 'לשולחן שבת',
      learning: 'ללימוד',
      home: 'לבית',
      treats: 'פינוקים',
    } as Record<ShopCategory | 'all', string>,
    soonTitle: 'זו רק ההתחלה',
    soonBody:
      'החנות עוד לא פתוחה, ויש עוד הרבה פרסים בדרך. נעדכן אותך ברגע שהיא נפתחת.',
    notOpenNote: 'החנות עוד לא פתוחה. נעדכן אותך כשאפשר לקנות.',
    collectBtn: 'לאסוף מרגליות',
    notify: {
      signUpBtn: 'לעדכן אותי במייל כשהחנות נפתחת',
      done: 'כשהחנות תיפתח נשלח מייל לכתובת',
      cancelBtn: 'לבטל את העדכון',
      error: 'זה לא נשמר. כדאי לנסות שוב.',
    },
    backAria: 'חזרה לחנות',
    priceAria: (pearls: number) => `${pearls} מרגליות`,
    balanceAria: (pearls: number) => `המרגליות שלי: ${pearls}`,
    prizes: {
      cards: {
        name: 'שאלה של שבת',
        brand: 'Yitale Deitel',
        wink: 'סוף סוף שאלה שהיא לא ״מתי אוכלים״',
        text: '24 קלפים שפותחים שיחה סביב השולחן, לילדים ולמבוגרים. על מה היית רוצה להגיד תודה השבוע?',
        details: [
          ['בפנים', '24 קלפי שאלות, ו-3 ריקים לשאלות שלכם'],
          ['איך', 'קובץ להורדה ולהדפסה בבית'],
        ],
      },
      chocolate: {
        name: 'שוקולד הולי קקאו',
        brand: 'Holy Cacao',
        wink: 'קדוש זה כבר בשם',
        text: 'טבלה שלמה של שוקולד חלב, רק שלך. או לשולחן שבת, אם בא לך לחלוק.',
        details: [
          ['גודל', '100 גרם, חלבי'],
          ['כשרות', 'בד״ץ העדה החרדית, לא לפסח'],
        ],
      },
      workshop: {
        name: 'כתיבה על קלף עם סופר סת״ם',
        brand: 'אוצר הסת״ם, צפת',
        wink: 'בלי מקש מחיקה',
        text: 'פוגשים סופר סת״ם, מחזיקים נוצה וכותבים על קלף אמיתי.',
        details: [
          ['כולל', 'כניסה לשניים, 75 דקות'],
          ['איפה', 'צפת, בתיאום מראש'],
        ],
      },
      chumash: {
        name: 'חומשי קורן לכיס',
        brand: 'הוצאת קורן',
        wink: 'שניים מקרא, אפס סוללה',
        text: 'חמישה כרכים קלים, עם רש״י ואונקלוס. ככה אפשר ללמוד גם בלי טלפון.',
        details: [
          ['בפנים', 'חמישה כרכים'],
          ['פירושים', 'רש״י ואונקלוס'],
        ],
      },
      graffiti: {
        name: 'סיור גרפיטי בפלורנטין',
        brand: 'בסלון, תל אביב',
        wink:
          'הכתובת על הקיר, הגרסה התל אביבית',
        text: 'יוצאים לרחובות פלורנטין וקוראים את הקירות עם מדריך.',
        details: [
          ['כולל', 'כרטיס לאחד'],
          ['איפה', 'תל אביב, מ-6 משתתפים'],
        ],
      },
      clay: {
        name: 'פיסול בחימר',
        brand: 'פאלט קרמיקס',
        wink:
          'כחומר ביד היוצר. היום זה תורך',
        text: 'סדנה קטנה בסטודיו, עם הידיים בתוך החומר.',
        details: [
          ['כולל', 'כרטיס לאחד'],
          ['איפה', 'ביתר עילית, בתיאום מראש'],
          ['למי', 'הסדנה פונה לנשים'],
        ],
      },
      mosaic: {
        name: 'פסיפס זכוכית',
        brand: 'בסלון, ירושלים',
        wink:
          'כאן מותר לשבור את הכלים',
        text: 'שעתיים וחצי של זכוכית צבעונית, עד שנולדים תמונה או שלט לבית.',
        details: [
          ['כולל', 'כרטיס לאחד וכל החומרים'],
          ['איפה', 'חוצות היוצר, בתיאום מראש'],
        ],
      },
      baking: {
        name: 'אפיית עוגות שמרים ורוגלך',
        brand: 'בסלון, תל אביב',
        wink:
          'דברים טובים צריכים זמן לתפוח',
        text: 'לשים, מגלגלים וממלאים, כשלוש שעות של ריח טוב.',
        details: [
          ['כולל', 'כרטיס לאחד, מ-8 משתתפים'],
          ['כשרות', 'רבנות תל אביב-יפו'],
        ],
      },
      koren: {
        name: 'כרטיס מתנה של קורן',
        brand: 'הוצאת קורן',
        wink:
          'לעם הספר תמיד חסר עוד ספר',
        text: 'לבחור לבד את הספר הבא על המדף.',
        details: [
          ['סכום', '50 ש״ח'],
        ],
      },
      bookshop: {
        name: 'כרטיס מתנה של צומת ספרים',
        brand: 'צומת ספרים',
        wink:
          'גם לספרים בלי רש״י',
        text: 'לבחור כל ספר שבא לך, בחנות או באתר.',
        details: [
          ['סכום', '50 ש״ח'],
          ['איך', 'כרטיס דיגיטלי'],
        ],
      },
      alefcard: {
        name: 'כרטיס מתנה של Alef Objects',
        brand: 'Alef Objects',
        wink:
          'מתחילים מאלף',
        text: 'חפצים יפים לבית ולתיק, שנולדו מהאותיות העבריות.',
        details: [
          ['סכום', '50 ש״ח'],
          ['איך', 'נשלח במייל, בלי תוקף'],
        ],
      },
      asufa: {
        name: 'כרטיס מתנה של אסופה',
        brand: 'אסופה, עיצוב ישראלי',
        wink:
          'יותר ממאה מעצבים ישראלים. הקושי הוא לבחור אחד',
        text: 'עיצוב ישראלי במקום אחד, מהדפסים ועד יודאיקה.',
        details: [
          ['סכום', '100 ש״ח'],
          ['איך', 'נשלח במייל או בהודעה'],
        ],
      },
      basalon: {
        name: 'כרטיס מתנה לסדנאות',
        brand: 'בסלון',
        wink:
          'נעשה, ורק אחר כך נשמע מה יצא',
        text: 'אלפי סדנאות בכל הארץ, ובוחרים לבד מה לנסות.',
        details: [
          ['סכום', '100 ש״ח'],
          ['איך', 'בלי תוקף'],
        ],
      },
      dvartorah: {
        name: 'דבר תורה אישי',
        brand: 'רק אצלנו',
        wink:
          'על הפרשה ועל השם שלך. כולם יחשבו שהכנת לבד',
        text: 'דבר תורה קצר שנכתב במיוחד בשבילך, בדף מעוצב לשולחן.',
        details: [
          ['בפנים', 'דף אחד, על פרשת השבוע'],
          ['איך', 'קובץ להדפסה בבית'],
        ],
      },
      blackbox: {
        name: 'סט הבדלה קטן',
        brand: 'נונה סטודיו',
        wink:
          'להבדיל מכל הסטים האחרים',
        text: 'סט הבדלה שלם שנכנס לתיק, גם לשבת מחוץ לבית.',
        details: [
          ['בפנים', 'נר בקופסה, בשמים, ברכות וחמסה'],
          ['שם', 'Black Box'],
        ],
      },
      napkins: {
        name: 'מעמד מפיות אלף',
        brand: 'Alef Objects',
        wink:
          'כי הסלט של סבתא תמיד מגיע לחולצה',
        text: 'מתכת מכופפת עם אלף חתוכה משני הצדדים.',
        details: [
          ['גודל', '14 על 12 ס״מ'],
          ['צבע', 'זהב או אפור'],
        ],
      },
      wineglass: {
        name: 'כוס יין אלף',
        brand: 'Alef Objects',
        wink:
          'לקידוש, או לאלף סיבות אחרות',
        text: 'כוס זכוכית אחת, עם אות אחת.',
        details: [
          ['בפנים', 'כוס אחת'],
        ],
      },
      esh: {
        name: 'פנקס ״אש״',
        brand: 'Alef Objects',
        wink:
          '״הלוא כה דברי כאש״, ב-40 גופנים',
        text: 'פנקס כיס לכל חידוש שעולה באמצע הלימוד.',
        details: [
          ['גודל', '14 על 9 ס״מ'],
          ['בפנים', '52 דפי משבצות'],
        ],
      },
      tape: {
        name: 'נייר דבק אלף־בית',
        brand: 'Alef Objects',
        wink:
          'סוף סוף חומר שנדבק',
        text: 'כל האותיות, מאלף ועד תו, על גליל אחד.',
        details: [
          ['אורך', '50 מטר'],
        ],
      },
      tote: {
        name: 'תיק בד ״העולם כולו תלוי בתיקון עצמך״',
        brand: 'כביש אחד',
        wink:
          'בלי לחץ. יש בו מקום גם לחומש',
        text: 'תיק בד שחור, עם מילים של האר״י.',
        details: [
          ['חומר', 'כותנה'],
        ],
      },
      dedication: {
        name: 'לעילוי נשמת, פרשה על שמך',
        brand: 'רק אצלנו',
        wink:
          'להקדיש את הלימוד של כל הלומדים באפליקציה לעילוי נשמת, לרפואת או לכל מטרה אחרת',
        text: 'שבוע אחד, פרשה אחת, וכל מי שלומד אותה לומד גם בשביל מי שבחרת.',
        details: [
          ['משך', 'שבוע אחד'],
          ['איפה', 'אצל כל הלומדים באפליקציה'],
        ],
      },
      mezuzah: {
        name: 'בית מזוזה טרצו',
        brand: 'יאר, ירושלים',
        wink:
          'הדלת הכי צבעונית בבניין',
        text: 'טרצו צבעוני על רקע לבן, לפתח של הבית.',
        details: [
          ['גודל', '10 או 12 ס״מ'],
          ['חשוב', 'מגיע בלי קלף'],
        ],
      },
      poster: {
        name: 'פוסטר ״זכני להיות איש שלום״',
        brand: 'כביש אחד',
        wink:
          'לתלות מול מי שלא שטף כלים',
        text: 'תפילה מתוך ליקוטי תפילות, בהדפסה מוגבלת.',
        details: [
          ['גודל', '50 על 70 ס״מ'],
        ],
      },
      hook: {
        name: 'מתלה אלף למפתחות',
        brand: 'Alef Objects',
        wink:
          'הדבר הראשון שמחפשים בבוקר',
        text: 'אות אחת ממתכת, עם שני ווים.',
        details: [
          ['צבע', 'אדום או שחור'],
          ['בפנים', 'ברגים ודיבלים'],
        ],
      },
      coasters: {
        name: 'תחתיות קומיקס מהתנ״ך',
        brand: 'אופק ורטמן',
        wink:
          'האבות והאימהות שומרים לך על השולחן',
        text: 'דמויות מהתנ״ך בסגנון קומיקס, על עץ מבריק.',
        details: [
          ['בפנים', 'חמש תחתיות'],
        ],
      },
      planter: {
        name: 'עציץ ״דבר אלי בעציץ״',
        brand: 'נונה סטודיו',
        wink:
          'הוא מקשיב. הוא סוקולנט',
        text: 'סוקולנט בעציץ בטון, על מגש בטון. עבודת יד.',
        details: [
          ['בפנים', 'צמח, עציץ ומגש'],
        ],
      },
      socks: {
        name: 'גרבי חלה',
        brand: 'גרובים',
        wink:
          'לא לכסות בזמן הקידוש',
        text: 'זוג גרביים עם חלות של שבת. מיוצר בישראל.',
        details: [
          ['מידות', '36 עד 40'],
          ['חומר', '80% כותנה'],
        ],
      },
      gefilte: {
        name: 'גפילטע למעיכה',
        brand: 'כלבו עיצובים',
        wink:
          'הגפילטע היחיד שכל העדות אוהבות',
        text: 'מחזיק מפתחות רך, למעוך כשהשבוע ארוך.',
        details: [
          ['סוג', 'מחזיק מפתחות'],
        ],
      },
      kugel: {
        name: 'קוגל ירושלמי',
        brand: 'פאשה, ירושלים',
        wink:
          'מתוק וחריף, כמו חברותא טובה',
        text: 'קוגל אמיתי מירושלים, לקידוש או לחצות.',
        details: [
          ['כמות', '5 עד 7 יחידות'],
          ['כשרות', 'רבנות ירושלים'],
        ],
      },
      shirt: {
        name: 'חולצת אברהם של ליליין',
        brand: 'כביש אחד',
        wink:
          'לך לך, אבל עם סטייל',
        text: 'אברהם אבינו בציור של אפרים משה ליליין, על חולצה שחורה.',
        details: [
          ['חומר', 'כותנה'],
        ],
      },
    } as Record<
      ShopPrizeId,
      {
        name: string;
        brand: string;
        /** The line with the smile */
        wink: string;
        text: string;
        details: [label: string, value: string][];
      }
    >,
  },

  group: {
    emptyState: 'לומדים יחד בחבורה',
  },

  chavura: {
    emptyHeading: 'לומדים יחד בחבורה',
    localModeNotice: 'התחבר לענן לחבורה',
    joinTab: 'הצטרף עם קוד',
    createTab: 'צור חבורה חדשה',
    codeLabel: 'קוד החבורה',
    codePlaceholder: 'ABCDEF',
    joinBtn: 'הצטרף לחבורה',
    joiningBtn: 'מצטרף...',
    groupNameLabel: 'שם החבורה',
    groupNamePlaceholder: 'למשל: חבורת בית המדרש',
    dedicationLabel: 'הקדשת הלימוד',
    dedicationPlaceholder: 'לעילוי נשמת / לרפואת / להצלחת...',
    studyTimeLabel: 'שעת לימוד מומלצת',
    studyTimePlaceholder: '21:00',
    createBtn: 'פתח חבורה',
    creatingBtn: 'פותח חבורה...',
    welcomeJoinedToast: (name: string) => `הצטרפת לחבורת ${name}`,
    welcomeCreatedToast: (name: string) => `חבורת ${name} נפתחה`,
    leftGroupToast: 'עזבת את החבורה.',
    errors: {
      groupNotFound: 'לא נמצאה חבורה עם הקוד שהוזן.',
      groupFull: 'החבורה מלאה (עד 10 חברים).',
      alreadyInGroup: 'חשבונך כבר משויך לחבורה פעילה.',
      invalidCode: 'נא להזין קוד הזמנה בן 6 תווים.',
      invalidGroupName: 'שם החבורה חייב להכיל בין 2 ל-40 תווים.',
      generic: 'הפעולה מול החבורה נכשלה. נסה שוב.',
    },

    incomingEncourage: (senderName: string) =>
      `${senderName} שלח לך שכוייח!`,
    incomingShkoyachPopup: (senderName: string) =>
      `${senderName} שלח לך שכוייח!`,
    shkoyachPopupDismissAria: 'סגירת התראת שכוייח',
    dismissBannerAria: 'סגירת התראה',

    inviteAria: 'הזמן לחבורה',
    inviteCodeTitle: 'קוד הזמנה לחבורה',
    copyCodeBtn: 'העתק קוד',
    copiedCodeBtn: 'הקוד הועתק',
    whatsappInviteBtn: 'שלח הזמנה בוואטסאפ',
    whatsappInviteText: (groupName: string, code: string, joinUrl: string) =>
      `מוזמן להצטרף לחבורת "${groupName}" בלשמה — לומדים יחד שניים מקרא ואחד תרגום במהלך השבוע.\nקוד חבורה: ${code}\nהצטרפות מהירה: ${joinUrl}`,

    editGroupAria: 'עריכת פרטי החבורה',
    editGroupTitle: 'עריכת פרטי החבורה',
    saveGroupBtn: 'שמור שינויים',
    savingGroupBtn: 'שומר...',
    groupUpdatedToast: 'פרטי החבורה עודכנו.',

    leaveGroupAria: 'עזוב חבורה',
    leaveGroupBtn: 'עזוב חבורה',
    leaveConfirmPrompt: 'לעזוב את החבורה הנוכחית?',
    leaveConfirmYes: 'כן, עזוב',
    leavingBtn: 'עוזב...',
    cancelBtn: 'ביטול',
    closeModalBtn: 'סגור',

    treasureParashaTitle: (parashaName: string) => `אוצר פרשת ${parashaName}`,
    treasureExplainBody: (target: number, bonusPearls: number) =>
      `כאשר תאספו יחד ${target} עליות בפרשה, כל חבר שלמד השבוע יזכה ב-${bonusPearls} מרגליות בונוס!`,
    treasureChestTapAria: 'אוצר החבורה — לחץ להסבר או פתיחה',
    treasureProgressAria: 'התקדמות אוצר החבורה השבועי',
    treasureRatio: (done: number, target: number) =>
      `\u2066${done} / ${target}\u2069`,
    treasureWeeklyLabel: (done: number, target: number) =>
      `${done} מתוך ${target} עליות השבוע`,
    openTreasureHeroBtn: 'פתח את האוצר',
    openingTreasureBtn: 'פותח אוצר...',
    needOneAliyahHint: 'השלם עלייה אחת לפתיחה',
    treasureClaimedBadge: 'האוצר נאסף השבוע',

    leaderBadge: 'ראש חבורה',
    studyingNowTooltip: 'לומד עכשיו',
    studyingCallTooltip: 'לומד עכשיו — מוזמן להתקשר לחברותא',
    studyingCallAria: (name: string) =>
      `${name} לומד עכשיו — מוזמן להתקשר לחברותא`,
    encourageBtn: 'שכוייח',
    shkoyachPartyLine: 'אפילו משה רבנו קיבל רק אחד!',
    shkoyachCount: (count: number) => `\u2066×${count}\u2069`,
    sendShkoyachAria: (memberName: string) => `שליחת שכוייח ל${memberName}`,
    sentBtn: 'נשלח',
    sentActionToast: (friendName: string) => `שכוייח נשלח ל${friendName}`,
    sendAlsoWhatsappBtn: 'שלח בוואטסאפ',
    whatsappEncourageText: (
      friendName: string,
      parashaName: string,
      appUrl: string
    ) =>
      `שכוייח ${friendName} על הלימוד היום בפרשת ${parashaName} בלשמה! ממשיכים לטפס יחד בחבורה: ${appUrl}`,

    parashaIdeaHeading: 'רעיון על הפרשה',
    parashaIdeaSubtitle: 'מתאפס בכל שבוע לפרשה חדשה',
    allMembersWroteBadge: 'כל החבורה כתבה השבוע',
    emptyIdeasTitle: 'עדיין לא נכתב רעיון על הפרשה השבוע',
    writeIdeaBtn: 'כתוב רעיון על הפרשה',
    editMyIdeaBtn: 'ערוך את הרעיון שלי',
    shkoyachBtn: 'שכוייח',
    deckCounter: (current: number, total: number) =>
      `\u2066${current} / ${total}\u2069`,
    prevNoteAria: 'הרעיון הקודם',
    nextNoteAria: 'הרעיון הבא',
    editNoteAria: 'עריכת רעיון',
    deleteNoteAria: 'מחיקת רעיון',
    confirmDeleteNotePrompt: 'למחוק את הרעיון מהחבורה?',
    confirmDeleteNoteYes: 'כן, מחק',
    todayLabel: 'היום',
    yesterdayLabel: 'אתמול',
    weekdayLabels: [
      'יום א׳',
      'יום ב׳',
      'יום ג׳',
      'יום ד׳',
      'יום ה׳',
      'יום ו׳',
      'שבת',
    ] as const,

    writerNewTitle: 'כתוב רעיון על הפרשה',
    writerEditTitle: 'ערוך את הרעיון שלי',
    writerPlaceholder:
      'כתוב רעיון קצר על הפרשה, פסוק שתפס אותך או נקודה לשולחן שבת...',
    writerRewardPill: (pearls: number) => `+${pearls} מרגליות`,
    writerCharCounter: (len: number, max: number) =>
      `\u2066${len}/${max}\u2069`,
    publishBtn: 'פרסם לחבורה',
    updateNoteBtn: 'עדכן רעיון',
    confirmPublishPrompt: 'לפרסם את הרעיון לחברי החבורה?',
    confirmPublishYes: 'כן, פרסם',
    backToEditBtn: 'חזור לעריכה',
    publishingBtn: 'מפרסם...',
    notePublishedToast: 'הרעיון פורסם לחבורה.',
    noteUpdatedToast: 'הרעיון עודכן.',
    noteDeletedToast: 'הרעיון נמחק.',
    closeWriterAria: 'סגירת עורך הרעיון',
  },

  study: {
    exitAria: 'יציאה למסלול',
    settingsAria: 'הגדרות תצוגה',
    verseProgressCounter: (current: number, total: number) =>
      `\u2066${current} / ${total}\u2069`,
    verseBadge: (verseNum: number) => `פסוק ${toHebrewNumeral(verseNum)}`,
    chapterVerseBadge: (chapter: number, verseNum: number) =>
      `פרק ${toHebrewNumeral(chapter)} • פסוק ${toHebrewNumeral(verseNum)}`,
    translations: {
      onkelos: 'אונקלוס',
      rashi: 'רש"י',
      en: 'EN',
    } as Record<TranslationMode, string>,
    drawerHeadingByMode: {
      onkelos: 'תרגום אונקלוס',
      rashi: 'פירוש רש״י',
      en: 'English',
    } as Record<TranslationMode, string>,
    showTranslationByMode: {
      onkelos: 'הצג אונקלוס',
      rashi: 'הצג רש״י',
      en: 'הצג אנגלית',
    } as Record<TranslationMode, string>,
    hideTranslationByMode: {
      onkelos: 'הסתר אונקלוס',
      rashi: 'הסתר רש״י',
      en: 'הסתר אנגלית',
    } as Record<TranslationMode, string>,
    settings: {
      title: 'הגדרות לימוד',
      translationLabel: 'תרגום ופרשנות',
      fontSizeLabel: 'גודל פסוק',
      fontSmaller: 'א-',
      fontLarger: 'א+',
      taamimLabel: 'טעמי המקרא',
      soundLabel: 'צלילי ממשק',
      on: 'פעיל',
      off: 'כבוי',
    },
    lockedHint: 'פתח תרגום להשלמת החותמת',
    noOnkelos: 'תרגום אונקלוס אינו זמין לפסוק זה',
    noRashi: 'אין פירוש רש"י על פסוק זה',
    noEnglish: 'התרגום לאנגלית אינו זמין לפסוק זה',
    nextBtn: 'הבא',
    toQuizBtn: 'לבוחן',
    prevAria: 'הקודם',
    loadingStep: 'טוען פסוקים...',
    round2BurstTitle: 'סבב שני',
  },

  quiz: {
    headerCounter: (current: number, total: number) =>
      `שאלה ${current} מתוך ${total}`,
    loadingQuiz: 'מכין שאלות...',
    fillBlankPrompt: 'השלם את המילה החסרה בפסוק',
    matchTranslationPrompt: 'איזה תרגום מתאים לפסוק?',
    matchContinuationPrompt: 'מהו ההמשך המדויק של הפסוק?',
    binaryOrderPrompt: 'איזה פסוק הופיע קודם בעלייה?',
    optionCardA: 'פסוק א',
    optionCardB: 'פסוק ב',
    curatedBinaryBadgeA: 'א׳',
    curatedBinaryBadgeB: 'ב׳',
    blankToken: '______',
    continueBtn: 'המשך',
    finishQuizBtn: 'לסיכום העלייה',
  },

  victory: {
    aliyahCompletedTitle: (aliyahName: string) => `עליית ${aliyahName} הושלמה`,
    blessedReviewTitle: 'חזרה מבורכת!',
    collectedPearlsLine: (count: number) =>
      count === 1 ? 'אספת מרגליה אחת' : `אספת ${count} מרגליות`,
    streakEarnedPill: '+ התמדה',
    collectingBtn: 'אוסף מרגליות...',
    returnToPathBtn: 'חזרה למסלול',
  },

  parashaChest: {
    title: 'אוצר הפרשה נפתח',
    subtitle: 'כתר השלמת כל שבע העליות בפרשה',
    buildupLabel: 'פותח את אוצר הפרשה...',
    bonusTally: (bonus: number) => `+${bonus} מרגליות הפרשה`,
    collectBtn: 'אסוף אוצר הפרשה',
    collectingBtn: 'אוסף אוצר הפרשה...',
  },

  chavuraChest: {
    title: 'אוצר החבורה נפתח',
    subtitle: 'כתר הלימוד המשותף של החבורה השבוע',
    buildupLabel: 'פותח את אוצר החבורה...',
    bonusTally: (bonus: number) => `+${bonus} מרגליות החבורה`,
    collectBtn: 'אסוף אוצר החבורה',
    collectingBtn: 'אוסף אוצר החבורה...',
  },

  admin: {
    triggerAria: 'פאנל ניהול',
    title: 'ניהול מערכת',
    closeAria: 'סגירת פאנל ניהול',
    tabs: {
      settings: 'הגדרות',
      questions: 'בנק שאלות',
      testing: 'כלי בדיקה',
      moderation: 'פיקוח חבורות',
      feedback: 'פידבקים',
    },
    settingsTab: {
      basePearlsLabel: 'מרגליות בסיס לעלייה',
      chestBonusLabel: 'בונוס אוצר הפרשה',
      shabbatNotePearlsLabel: 'בונוס פתק לשבת',
      groupChestPearlsLabel: 'בונוס אוצר החבורה',
      invitePearlsLabel: 'מרגליות על חבר שהצטרף',
      shabbatSafeLabel: 'רצף שומר שבת',
      activeState: 'פעיל',
      inactiveState: 'כבוי',
      saveBtn: 'שמור הגדרות',
      savingBtn: 'שומר...',
      savedToast: 'ההגדרות נשמרו ועודכנו בהצלחה.',
      saveErrorToast: 'שמירת ההגדרות נכשלה.',
    },
    questionsTab: {
      parashaSelectLabel: 'פרשה פעילה',
      aliyahSelectLabel: 'עלייה',
      existingHeading: (count: number) => `שאלות קיימות בעלייה (${count})`,
      emptyList: 'אין עדיין שאלות ערוכות לעלייה זו. המערכת תייצר שאלות אוטומטיות.',
      editBtn: 'ערוך',
      deleteBtn: 'מחק',
      confirmDeletePrompt: 'למחוק שאלה זו לצמיתות?',
      confirmDeleteYes: 'כן, מחק',
      cancelBtn: 'ביטול',
      editorNewHeading: 'הוספת שאלה חדשה',
      editorEditHeading: 'עריכת שאלה',
      cancelEditBtn: 'ביטול עריכה',
      typeLabels: {
        multiple_choice: 'אמריקאית',
        fill_blank: 'השלמת מילה',
        binary: 'בחירה בין 2',
      } as Record<CuratedQuestionType, string>,
      promptLabel: 'נוסח השאלה / הפסוק',
      promptPlaceholder:
        'לדוגמה: איזה תרגום מתאים לפסוק? (בהשלמת מילה ניתן לשלב ______ בתוך הפסוק)',
      optionsLabel: 'אפשרויות תשובה (סמן את התשובה הנכונה)',
      optionPlaceholder: (idx: number) => `אפשרות ${idx + 1}`,
      correctRadioAria: (idx: number) => `סמן אפשרות ${idx + 1} כנכונה`,
      addQuestionBtn: 'הוסף שאלה',
      updateQuestionBtn: 'עדכן שאלה',
      savingQuestionBtn: 'שומר שאלה...',
      questionSavedToast: 'השאלה נשמרה בבנק השאלות.',
      questionDeletedToast: 'השאלה נמחקה.',
      questionErrorToast: 'שגיאה בשמירת השאלה. בדוק הרשאות וחיבור.',
      validationMissingFields: 'נא למלא את נוסח השאלה וכל אפשרויות התשובה.',
      bulkImportToggle: 'ייבוא JSON מהיר',
      bulkImportHint:
        'הדבק מערך JSON של שאלות עבור הפרשה הנבחרת: [{ "aliyah_num": 1, "question_type": "multiple_choice", "prompt": "...", "options": ["...", "...", "..."], "correct_index": 0 }]',
      bulkImportBtn: 'ייבא שאלות לפרשה',
      bulkImportingBtn: 'מייבא...',
      bulkSuccessToast: (count: number) => `יובאו ${count} שאלות בהצלחה.`,
      bulkInvalidJson: 'מבנה ה-JSON אינו תקין. ודא שמדובר במערך שאלות חוקי.',
      bulkItemError: (idx: number, detail: string) =>
        `שגיאה בפריט #${idx + 1}: ${detail}`,
      bulkErrAliyah: 'aliyah_num חייב להיות מספר בין 1 ל-7.',
      bulkErrType:
        'question_type חייב להיות multiple_choice, fill_blank או binary.',
      bulkErrPrompt: 'חסר שדה prompt טקסטואלי.',
      bulkErrOptionsCount: (expected: number) =>
        `נדרשות בדיוק ${expected} אפשרויות תשובה לא ריקות.`,
      bulkErrCorrectIdx: 'correct_index חורג ממספר האפשרויות.',
    },
    testingTab: {
      accountOnlyNotice: 'פועל על החשבון שלך בלבד',
      bypassDayLockLabel: 'עקיפת נעילת ימים',
      bypassDayLockDesc: 'פותח זמנית את כל 7 העליות של השבוע הנוכחי לבדיקה.',
      markSevenBtn: 'סמן 7 עליות (בדיקת אוצר)',
      markingSevenBtn: 'מסמן 7 עליות...',
      markedSevenToast: '7 העליות סומנו כהושלמו עבור החשבון שלך.',
      resetParashaBtn: 'אפס התקדמות בפרשה הנוכחית',
      resetConfirmPrompt:
        'לאפס את ההתקדמות ואוצר הפרשה בחשבון שלך עבור הפרשה הנוכחית בלבד?',
      resetConfirmYes: 'כן, אפס פרשה זו',
      resettingBtn: 'מאפס...',
      resetDoneToast: 'ההתקדמות בפרשה הנוכחית אופסה.',
      actionErrorToast: 'הפעולה נכשלה מול שרת הענן.',
    },
    moderationTab: {
      loading: 'טוען נתוני פיקוח...',
      refreshBtn: 'רענן',
      groupsHeading: (count: number) => `חבורות פעילות (${count})`,
      emptyGroups: 'אין חבורות פעילות',
      inviteCodeTag: (code: string) => `קוד: \u2066${code}\u2069`,
      membersCountTag: (count: number) => `${count} חברים`,
      deleteGroupBtn: 'מחק חבורה',
      confirmDeleteGroupPrompt: 'למחוק חבורה זו לצמיתות?',
      confirmDeleteYes: 'כן, מחק',
      groupDeletedToast: 'החבורה נמחקה.',
      notesHeading: (count: number) => `פתקי שבת אחרונים (${count})`,
      emptyNotes: 'אין פתקי שבת',
      deleteNoteBtn: 'מחק פתק',
      confirmDeleteNotePrompt: 'למחוק פתק זה לצמיתות?',
      noteDeletedToast: 'הפתק נמחק.',
      moderationErrorToast: 'הפעולה נכשלה.',
    },
    feedbackTab: {
      views: { feedback: 'פידבקים', usage: 'שימוש', users: 'משתמשים' },
      ranges: {
        week: '7 ימים',
        month: '30 יום',
        all: 'הכול',
        custom: 'תאריכים',
      },
      fromLabel: 'מתאריך',
      toLabel: 'עד תאריך',
      includeAdmins: 'כולל מנהלים',
      frequencyFilterLabel: 'סינון לפי תדירות',
      allFrequencies: 'כל המשתמשים',
      refreshAria: 'רענון',
      loading: 'טוען נתונים...',
      loadError: 'טעינת הנתונים נכשלה. אפשר לנסות לרענן.',
      emptyFeedback: 'אין פידבקים בתאריכים ובסינון שנבחרו',
      emptyUsers: 'אין משתמשים שמתאימים לסינון',
      screens: {
        path: 'מסלול',
        group: 'חבורה',
        shop: 'חנות',
        study: 'לימוד',
        about: 'אודות',
      } as Record<FeedbackScreen, string>,
      frequency: {
        new: 'רק הצטרפו',
        daily: 'כמעט כל יום',
        weekly: 'כל שבוע',
        monthly: 'מדי פעם',
        dormant: 'לא פעילים חודש',
      } as Record<UsageFrequency, string>,
      userFrequency: {
        new: 'משתמש חדש',
        daily: 'כמעט כל יום',
        weekly: 'כל שבוע',
        monthly: 'מדי פעם',
        dormant: 'לא פעיל חודש',
      } as Record<UsageFrequency, string>,
      sources: {
        invite: 'הזמנה מחבר',
        link: 'קישור מאתר אחר',
        direct: 'כניסה ישירה',
        unknown: 'לא ידוע',
      } as Record<UsageSource, string>,
      devices: {
        ios: 'אייפון',
        android: 'אנדרואיד',
        desktop: 'מחשב',
      } as Record<UsageDevice, string>,
      adminTag: 'ניהול',
      snapshotNote: 'הנתונים מרגע הכתיבה',
      moreDetails: 'כל הפרטים',
      summary: (days: number, aliyot: number, streak: number) =>
        [
          days === 0
            ? 'הצטרפות היום'
            : days === 1
            ? 'יום אחד באפליקציה'
            : `${days} ימים באפליקציה`,
          aliyot === 1 ? 'עלייה אחת' : `${aliyot} עליות`,
          ...(streak > 1 ? [`רצף של ${streak} ימים`] : []),
        ].join(' · '),
      details: {
        joined: 'הצטרפות',
        lastActive: 'פעילות אחרונה',
        activeDays: 'ימים פעילים',
        visits: 'כניסות ב-30 יום',
        aliyot: 'עליות שהושלמו',
        parashot: 'פרשות שלמות',
        studyDays: 'ימי לימוד',
        streak: 'רצף נוכחי / שיא',
        pearls: 'מרגליות',
        chavura: 'חבורה',
        notes: 'פתקי שבת',
        feedback: 'פידבקים קודמים',
        invitesShared: 'הזמנות ששיתפו',
        friendsJoined: 'חברים שהצטרפו דרכם',
        device: 'מכשיר',
        source: 'דרך הגעה',
      },
      none: 'אין',
      never: 'עוד לא',
      notRecorded: 'עוד לא נאסף',
      ofDays: (count: number, total: number) => `${count} מתוך ${total}`,
      installedDevice: (device: string) => `${device}, מותקנת`,
      sourceInvite: (name: string, inferred: boolean) =>
        inferred ? `כנראה הזמנה של ${name}` : `הזמנה של ${name}`,
      sourceLink: (site: string) => `קישור: ${site}`,
      tiles: {
        activeUsers: 'משתמשים פעילים',
        newUsers: 'הצטרפו',
        aliyot: 'עליות שהושלמו',
        visits: 'כניסות',
      },
      ofUsers: (total: number) => `מתוך ${total}`,
      change: (diff: number) =>
        diff === 0
          ? 'כמו בתקופה הקודמת'
          : `${Math.abs(diff)} ${diff > 0 ? 'יותר' : 'פחות'} מהתקופה הקודמת`,
      trackingNote: (date: string) =>
        `כניסות נספרות מ-${date}. לפני כן, ״פעיל״ הוא מי שהשלים עלייה.`,
      trackingNotStarted: 'ספירת הכניסות עוד לא התחילה.',
      activeChart: {
        day: 'משתמשים פעילים בכל יום',
        week: 'משתמשים פעילים בכל שבוע',
        month: 'משתמשים פעילים בכל חודש',
      },
      aliyotChart: {
        day: 'עליות שהושלמו בכל יום',
        week: 'עליות שהושלמו בכל שבוע',
        month: 'עליות שהושלמו בכל חודש',
      },
      aliyahWord: 'עלייה',
      byAliyahTitle: 'כמה פעמים הושלמה כל עלייה',
      frequencyTitle: 'באיזו תדירות משתמשים (30 הימים האחרונים)',
      sourceTitle: 'איך הגיעו',
      featuresTitle: 'שימוש בחלקים אחרים',
      inChavura: 'משתמשים בחבורה, כרגע',
      quizAverage: 'ממוצע מרגליות בחידון (מתוך 3)',
      notesCount: 'פתקי שבת שנכתבו',
      encouragements: 'עידודים שנשלחו',
      aboutTitle: 'מסך אודות',
      aboutPeople: 'אנשים שפתחו אותו',
      aboutOpens: 'פתיחות בסך הכול',
      aboutFeedback: 'פידבקים שנשלחו משם',
      shop: {
        title: 'החנות',
        visitors: 'כמה אנשים נכנסו לחנות',
        visits: 'כמה פעמים נכנסו בסך הכול',
        prizesTitle: 'כמה אנשים פתחו כל פרס',
        filtersTitle: 'כמה אנשים סיננו לפי כל סוג',
        loadError: 'נתוני החנות לא נטענו.',
        notifyCount: 'כמה אנשים ביקשו מייל כשהחנות נפתחת, מאז ההתחלה',
        copyEmailsBtn: 'להעתיק את כתובות המייל',
        emailsCopied: 'הכתובות הועתקו. במייל מדביקים אותן בשדה ״עותק מוסתר״.',
        copyFailed: 'ההעתקה לא הצליחה.',
        trackingNote: (date: string) => `החנות נספרת מ-${date}.`,
        trackingNotStarted: 'עוד לא נכנסו לחנות מאז שהתחילה הספירה.',
      },
      invitesTitle: 'הזמנת חברים',
      invitesShared: 'הזמנות ששותפו',
      inviteSharers: 'משתמשים ששיתפו הזמנה',
      friendsJoined: 'חברים שהצטרפו דרך הזמנה',
      invitePearls: 'מרגליות שניתנו על הזמנות',
      invitesNote:
        'הזמנה נספרת כשנפתח וואטסאפ או כשמועתק קישור או קוד חבורה. אי אפשר לדעת אם ההודעה נשלחה.',
      invitesByUserTitle: 'כמה הזמנות שיתף כל משתמש, מאז ההתחלה',
    },
  },
} as const;

export function mapAuthErrorToHebrew(rawMessage: string): string {
  const msg = rawMessage.toLowerCase();
  if (
    msg.includes('invalid login credentials') ||
    msg.includes('invalid_credentials')
  ) {
    return HE.auth.errors.invalidCredentials;
  }
  if (
    msg.includes('already registered') ||
    msg.includes('already been registered') ||
    msg.includes('user_already_exists')
  ) {
    return HE.auth.errors.alreadyRegistered;
  }
  if (
    msg.includes('password should be at least') ||
    msg.includes('weak_password')
  ) {
    return HE.auth.errors.weakPassword;
  }
  if (msg.includes('email not confirmed')) {
    return HE.auth.errors.emailNotConfirmed;
  }
  if (
    msg.includes('rate limit') ||
    msg.includes('for security purposes') ||
    msg.includes('too many requests')
  ) {
    return HE.auth.errors.rateLimit;
  }
  if (msg.includes('different from the old password')) {
    return HE.auth.errors.samePassword;
  }
  if (msg.includes('unable to validate email') || msg.includes('invalid email')) {
    return HE.auth.errors.invalidEmail;
  }
  return HE.auth.errors.generic;
}

export function mapChavuraErrorToHebrew(rawMessage: string): string {
  const msg = rawMessage.toUpperCase();
  if (msg.includes('GROUP_NOT_FOUND') || msg.includes('CHAVURA_NOT_FOUND') || msg.includes('INVALID_CODE')) {
    return HE.chavura.errors.groupNotFound;
  }
  if (msg.includes('GROUP_FULL') || msg.includes('CHAVURA_FULL') || msg.includes('MAX_MEMBERS')) {
    return HE.chavura.errors.groupFull;
  }
  if (msg.includes('ALREADY_IN_GROUP') || msg.includes('ALREADY_MEMBER') || msg.includes('23505')) {
    return HE.chavura.errors.alreadyInGroup;
  }
  return HE.chavura.errors.generic;
}

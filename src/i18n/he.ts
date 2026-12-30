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

  ui: {
    closeAria: 'סגירה',
    mainNavAria: 'ניווט ראשי',
    optional: 'לא חובה',
  },

  setupNotice: {
    badge: 'הגדרת סביבה',
    title: 'חיבור הענן ממתין להגדרה',
    body: 'הוסף קובץ .env עם VITE_SUPABASE_URL ו-VITE_SUPABASE_ANON_KEY (לפי .env.example) כדי להפעיל התחברות וסנכרון ענן.',
    continueLocalBtn: 'המשך במצב מקומי',
  },

  auth: {
    welcomeKicker: 'מתחילים?',
    welcomeTitle: 'הפרשה יוצאת לדרך. באים?',
    welcomeBody: 'עלייה אחת ביום, ובשבת כבר סיימנו פרשה שלמה.',
    welcomeQuote: '״לעולם ישלים אדם פרשיותיו עם הציבור, שניים מקרא ואחד תרגום״',
    welcomeQuoteSource: 'ברכות ח ע״א',
    welcomeEmailBtn: 'כניסה במייל',
    welcomeGoogleBtn: 'כניסה עם גוגל',
    welcomeSignUpLink: 'אין לי חשבון, רוצה להירשם',
    invitedPill: 'מחכים לך בחבורה! נשאר רק להתחבר',
    signInTab: 'התחברות',
    signUpTab: 'הרשמה',
    continueWithGoogleBtn: 'המשך עם Google',
    orDivider: 'או',
    displayNameLabel: 'השם שלך',
    displayNamePlaceholder: 'איך נקרא לך?',
    emailLabel: 'אימייל',
    emailPlaceholder: 'name@example.com',
    passwordLabel: 'סיסמה',
    passwordPlaceholder: 'לפחות 6 תווים',
    newPasswordLabel: 'סיסמה חדשה',
    forgotPasswordLink: 'שכחתי סיסמה?',
    backToSignInLink: 'חזרה להתחברות',
    forgotTitle: 'איפוס סיסמה',
    forgotSubtitle: 'נשלח לך למייל קישור לבחירת סיסמה חדשה.',
    recoveryTitle: 'סיסמה חדשה',
    recoverySubtitle: 'עוד רגע חוזרים ללמוד, צריך רק לבחור סיסמה.',
    signInBtn: 'כניסה למסלול',
    signUpBtn: 'יצירת חשבון',
    sendResetBtn: 'שליחת קישור למייל',
    updatePasswordBtn: 'שמירה והמשך',
    loadingBtn: 'רק רגע...',
    resetEmailSent: 'שלחנו לך מייל עם קישור לבחירת סיסמה חדשה.',
    confirmEmailSent: 'שלחנו לך מייל. לוחצים על הקישור שבו, ואפשר להתחיל ללמוד.',
    passwordUpdated: 'הסיסמה עודכנה בהצלחה.',
    errors: {
      missingConsent: 'כדי להירשם צריך לאשר את תנאי השימוש ואת מדיניות הפרטיות.',
      missingDisplayName: 'איך נקרא לך? חסר כאן שם.',
      invalidEmail: 'משהו בכתובת המייל לא נראה נכון. כדאי לבדוק אותה.',
      weakPassword: 'בסיסמה צריכים להיות לפחות 6 תווים.',
      invalidCredentials: 'המייל או הסיסמה לא נכונים. כדאי לבדוק ולנסות שוב.',
      alreadyRegistered: 'כבר יש חשבון עם המייל הזה. אפשר פשוט להתחבר.',
      emailNotConfirmed: 'נשאר לאשר את המייל ששלחנו לך. לא הגיע? כדאי להציץ בספאם.',
      rateLimit: 'היו הרבה ניסיונות ברצף. כדאי לחכות קצת ולנסות שוב.',
      samePassword: 'זו הסיסמה הקודמת שלך. צריך לבחור אחת חדשה.',
      generic: 'משהו השתבש בדרך. כדאי לנסות שוב עוד רגע.',
    },
  },

  account: {
    buttonAria: 'פרופיל וחשבון',
    defaultReaderName: 'חברותא',
    localModeTag: 'בלי חשבון',
    changeAvatarBtn: 'החלפת תמונה',
    uploadingAvatarBtn: 'מעלה...',
    removeAvatarBtn: 'הסרת תמונה',
    avatarUploadError: 'התמונה לא עלתה. כדאי לנסות שוב.',
    installAppBtn: 'הוספה למסך הבית',
    installIosHint: 'באייפון: לוחצים על שיתוף, ואז על ״הוסף למסך הבית״',
    musicLabel: 'מוזיקת רקע',
    sfxLabel: 'צלילים',
    signOutBtn: 'התנתקות',
  },

  stats: {
    streakAria: 'רצף התמדה',
    pearlsAria: 'קופת המרגליות',
    streakTitle: 'הרצף שלך',
    streakStudiedToday: 'למדת גם היום, והאש ממשיכה לדלוק.',
    continueBtn: 'המשך',
    streakNone: 'היום יום טוב להתחיל',
    streakOne: 'יום אחד ברצף',
    streakMany: (days: number) => `${days} ימים ברצף`,
    currentStreakLine: (streak: number): string =>
      streak === 0
        ? HE.stats.streakNone
        : streak === 1
        ? HE.stats.streakOne
        : HE.stats.streakMany(streak),
    longestStreakBadge: (longest: number) => `שיא: ${longest}`,
    streakPopoverDesc: '״עשה תורתך קבע״. כל יום של לימוד מוסיף להבה.',
    pearlsPopoverTitle: (pearls: number) => `המרגליות שלך: ${pearls}`,
    pearlsPopoverDesc: '״יקרה היא מפנינים״. מרגליות מקבלים על עליות, חידונים ואוצר הפרשה, ובקרוב קונים בהן פרסים בחנות.',
  },

  banner: {
    parashaPrefix: 'פרשת',
    openArchiveAria: 'בחירת פרשה מהפרשות הקודמות',
    pastParashaBadge: 'פרשה קודמת',
    nextParashaBadge: 'הפרשה הבאה',
    returnToCurrentWeekBtn: 'חזרה לפרשת השבוע',
    fallbackBadge: 'אין חיבור כרגע',
    loadingParasha: 'הפרשה בדרך...',
  },

  offline: {
    kicker: 'אין חיבור',
    title: 'הפרשה מחכה לך',
    body: 'הפרשה האחרונה שלך שמורה, אפשר להמשיך ללמוד גם בלי חיבור.',
    bodyNothingSaved: 'עוד לא נשמרה כאן הפרשה של השבוע. בינתיים אפשר ללמוד את פרשת בראשית.',
    continueBtn: 'לימוד בלי חיבור',
    retryBtn: 'ניסיון נוסף',
  },

  archive: {
    title: 'פרשות קודמות',
    subtitle: '״אין מוקדם ומאוחר בתורה״. אפשר להשלים מתי שנוח.',
    closeAria: 'סגירת הפרשות הקודמות',
    thisWeekBadge: 'השבוע',
    chestClaimedAria: 'אוצר הפרשה נאסף',
    loadingInitial: 'הפרשות בדרך...',
    loadMoreBtn: 'עוד פרשות',
    loadingMoreBtn: 'טוען...',
    noMoreParashiot: 'אלה כל הפרשות שיש כאן כרגע',
  },

  steps: {
    todayPointer: 'הלימוד של היום',
    completedAria: (aliyahName: string, pearls: number) =>
      `${aliyahName}, הושלם, ${HE.victory.collectedPearlsLine(pearls)}`,
    fridayClusterLabel: 'מדרגת ערב שבת',
    unlocksTomorrow: 'נפתח מחר',
    unlocksOnDay: (dayName: string) => `נפתח ביום ${dayName}`,
    studyTodayBtn: 'ללימוד של היום',
    studyDayBtn: (dayName: string) => `ללימוד של ${dayName}`,
    catchUpBtn: (dayName: string) => `להשלים את ${dayName}`,
    doneForToday: 'סיימת להיום.',
    dayOpensTomorrow: (dayName: string) => `${dayName} נפתח מחר`,
    doneWithParasha: 'איזה כיף, סיימת את כל הפרשה!',
    nextParashaBtn: (parashaName: string) => `לפרשת ${parashaName}`,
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
    treasureLockedHeading: 'יגעת ומצאת? תאמין!',
    treasureLockedPopoverBody: (bonusPearls: number) =>
      `הפרשה מחולקת לשבע עליות, שבעה חלקים קצרים. אחרי הלימוד השביעי מקבלים ${bonusPearls} מרגליות.`,
    treasurePopoverCloseBtn: 'סגירה',
    treasurePopoverCloseAria: 'סגירת חלון אוצר הפרשה',
    treasureTapCallout: 'לפתוח את אוצר הפרשה',
    treasureUnlockedStatus: 'אוצר הפרשה כבר אצלך',
  },

  nav: {
    path: 'לימוד',
    group: 'חבורה',
    shop: 'חנות',
  },

  invite: {
    openBtn: (pearls: number) => `הזמינו חברים והרוויחו ${pearls} מרגליות`,
    bannerTitle: 'הזמינו חברים',
    bannerBody: (pearls: number) => `והרוויחו ${pearls} מרגליות`,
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
    joinedOne: (name: string) => `${name} כבר בלשמה, בזכותך!`,
    joinedMany: (count: number) => `${count} חברים כבר בלשמה, בזכותך!`,
    joinedNotice: (names: string[]): string =>
      names.length === 1
        ? HE.invite.joinedOne(names[0])
        : HE.invite.joinedMany(names.length),
    joinedPearls: (pearls: number) => `\u2066+${pearls}\u2069 מרגליות`,
    dismissAria: 'סגירת ההודעה',
  },

  feedback: {
    openBtn: 'הערות, בקשות ותלונות',
    subtitle: 'מה עובד, מה מפריע, מה חסר. כל הודעה מגיעה אלינו.',
    typeAria: 'סוג ההודעה',
    types: { note: 'הערה', request: 'בקשה', complaint: 'תלונה' },
    messageLabel: 'הפידבק שלך',
    placeholder: 'אפשר לכתוב כאן הכול',
    sendBtn: 'שליחה',
    sendingBtn: 'שולחים...',
    sentTitle: 'תודה, קיבלנו!',
    sentBody: '״מכל מלמדיי השכלתי״, וגם ממך.',
    errorBody: 'השליחה לא הצליחה. הטקסט שמור כאן, אפשר לנסות שוב.',
    closeBtn: 'סגירה',
  },

  reminders: {
    offerBtn: 'רוצה תזכורת?',
    menuLabel: 'תזכורות',
    menuOn: (time: string) => `בכל יום ב-${time}`,
    menuOff: 'כבויות',
    title: 'עשית בשכל',
    body: 'כדי להתמיד בלימוד צריך תזכורות, מה לעשות.',
    hourQuestion: 'באיזו שעה נוח לך?',
    otherHour: 'שעה אחרת',
    agreeBtn: 'לאשר תזכורות',
    saveBtn: 'שמירת השעה',
    stopBtn: 'לכבות את התזכורות',
    laterBtn: 'לא עכשיו',
    closeBtn: 'סגירה',
    error: 'זה לא נשמר. כדאי לנסות שוב.',
    homeScreenBody:
      'באייפון הן מגיעות רק כשלשמה על מסך הבית, אז קודם נוסיף אותה.',
    homeScreenBtn: 'הוספה למסך הבית',
    guideKicker: 'שלושה צעדים קטנים',
    guideTitle: 'הוספה למסך הבית',
    guideShare: 'לוחצים על שיתוף',
    guideShareHint: 'לא רואים אותו? הוא בתוך שלוש הנקודות',
    guideAdd: 'בוחרים ״הוספה למסך הבית״ ומאשרים',
    guideOpen: 'פותחים את לשמה ממסך הבית, ומשם ממשיכים לתזכורת',
    resumedKicker: 'ממשיכים מאיפה שעצרנו',
    resumedTitle: 'נשאר רק לאשר',
    resumedBody: 'לשמה כבר על מסך הבית.',
    doneTitle: 'קבענו',
    doneBody: (time: string) =>
      `נזכיר לך בכל יום ב-${time}, אם עוד לא למדת. בשבת ובחג לא נשלח כלום, וביום שלפניהם נזכיר עוד לפני הכניסה.`,
    doneChange: 'אפשר לשנות או לכבות בתפריט, בשורה ״תזכורות״.',
    blockedTitle: 'ההתראות חסומות',
    blockedBody:
      'הטלפון לא מרשה ללשמה לשלוח התראות. אפשר לשנות את זה בהגדרות הטלפון, תחת ״התראות״, ואז לחזור לכאן.',
    unsupportedTitle: 'כאן אין תזכורות',
    unsupportedBody:
      'הדפדפן הזה לא יודע לקבל תזכורות. כדאי לעדכן את הטלפון, או לפתוח את לשמה בדפדפן אחר.',
    stoppedTitle: 'התזכורות כבויות',
    stoppedBody: 'אפשר להדליק אותן שוב בכל רגע, בתפריט.',
    // The notification itself. Written also in supabase/functions/send-reminders, for when
    // no admin edited them.
    pushTitle: 'הלימוד של היום מחכה לך',
    pushBody: 'כמה דקות, ועוד מדרגה בהר מאחוריך.',
  },

  firstStudy: {
    title: 'איזה כיף שבאת!',
    body: 'האפליקציה חדשה, ואנחנו בונים אותה יחד עם מי שלומד בה.',
    likedQuestion: 'איך היה הלימוד הראשון?',
    liked: { yes: 'אהבתי', okay: 'היה בסדר', no: 'פחות התחברתי' },
    wayQuestion: 'איך נוח לך ללמוד?',
    wayBody: 'כל אחד לומד שניים מקרא קצת אחרת. נשמח להתאים את עצמנו גם אליך.',
    ways: {
      verse: 'פסוק פעמיים, ואז תרגום',
      all: 'הכול פעמיים, ואז תרגום',
      rashi: 'פעמיים מקרא, ואז רש״י',
      app: 'כמו עכשיו באפליקציה',
      other: 'יש לי דרך אחרת',
    },
    textLabel: 'רוצה לספר לנו עוד?',
    textPlaceholder: 'הדרך שלך, מה היה טוב ומה חסר',
    sentBody: 'נקרא הכול, ונשתמש בזה כדי לשפר את הלימוד.',
    doneBtn: 'סיום',
    /** Head the answers in the admin feedback list */
    savedTitle: 'אחרי הלימוד הראשון',
    savedWay: 'איך נוח ללמוד',
  },

  about: {
    openBtn: 'אודות והודות',
    title: 'מי אנחנו?',
    body: 'חיפשנו דרך כיפית ללמוד, ובסוף פשוט בנינו אחת. אנחנו שירה ואריה, צמד למדנים ותלמידי חכמים דגולים (עדות עצמית), שאוהבים לערבב קודש בחול. לומדים קצת בכל יום, לבד או בחבורה, ועד שבת הפרשה שלמה. ואם התחלתם רק בשביל המרגליות, לא נורא: ״מתוך שלא לשמה, בא לשמה״.',
    linksLabel: 'מסמכים',
    closeBtn: 'סגירה',
  },

  legal: {
    /** Also saved with each sign-up, as the version the user accepted */
    updatedDate: '30.12.2026',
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
              'הרעיונות על הפרשה, השמות והתמונות שמעלים נשארים של מי שהעלה אותם, והאחריות עליהם היא שלו. ההעלאה מרשה לנו לשמור אותם ולהציג אותם באפליקציה, למשל לחברי החבורה. אנחנו לא בודקים תוכן כזה מראש, והוא לא מבטא את דעתנו.',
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
              'הטקסטים מגיעים מאתר ספריא (Sefaria), וכל טקסט כפוף לרישיון שלו. נוסח המקרא: ״מקרא על פי המסורה״, מתוך ויקיטקסט, ברישיון CC BY-SA. תרגום אונקלוס: Sifsei Chachomim Chumash, בהוצאת Metsudah Publications, 2009, ברישיון CC BY-NC. התרגום לאנגלית: The JPS Tanakh: Gender-Sensitive Edition, בהוצאת Jewish Publication Society, ברישיון CC BY-NC. רישיון CC BY-NC מתיר שימוש לא מסחרי בלבד. רש״י: מהדורת רוזנבאום וזילברמן, 1929–1934, נחלת הכלל. הטקסטים מוצגים בעיבוד קל, למשל בלי טעמים או סימני עיצוב. נוסחי הרישיונות: creativecommons.org. הגופנים: Noto Serif Hebrew לפסוקים ו-Secular One לכל השאר, שניהם ברישיון SIL Open Font License. ספריא ובעלי הזכויות האחרים לא קשורים לאפליקציה ולא אחראים לה.',
              'העיצוב, האיורים והתכנים שיצרנו שייכים לנו, ואין להעתיק אותם בלי רשות.',
            ],
          },
          {
            heading: 'שירותים של אחרים',
            body: [
              'האפליקציה נעזרת בשירותים שאנחנו לא מפעילים, כמו ספריא, Supabase, Cloudflare, Google ו-WhatsApp. אנחנו לא אחראים לתקלות, לתוכן או לכללים שלהם.',
            ],
          },
          {
            heading: 'אחריות',
            body: [
              'האפליקציה ניתנת בחינם וכמו שהיא (AS IS), בלי התחייבות שתהיה זמינה, מדויקת או נקייה מתקלות, או שתתאים לצורך מסוים. השימוש בה הוא באחריות מי שמשתמש.',
              'ככל שהחוק מאפשר, לא נהיה אחראים לנזק ישיר או עקיף שנגרם מהשימוש באפליקציה, מחוסר האפשרות להשתמש בה, מטעות בתוכן, מתוכן של משתמשים אחרים או מאובדן של נתונים, כמו התקדמות, רעיונות על הפרשה ומרגליות.',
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
              'כניסה עם גוגל: אם בחרת בה, גוגל מעבירה לנו את כתובת המייל, השם ותמונת הפרופיל שלך, ויודעת שנכנסת ל״לשמה״. את הסיסמה שלך בגוגל אנחנו לא מקבלים.',
              'לימוד: העליות שהושלמו, תוצאות השאלות, רצפים ומרגליות.',
              'חבורה: החבורה שלך, הרעיונות על הפרשה והלייקים, השכוייח ששלחת וקיבלת.',
              'שימוש: באילו ימים נפתחה האפליקציה וכמה פעמים, סוג המכשיר, האם האפליקציה מותקנת, איך הגעת אלינו, ופתיחה של מסך האודות.',
              'תזכורות: רק אם הדלקת אותן, נשמרים השעה שבחרת, אזור הזמן של הטלפון, וכתובת טכנית שהדפדפן נותן כדי שנוכל לשלוח אליו. נשמר גם מתי הדלקת או כיבית, ומתי תזכורת נשלחה ונלחצה.',
              'חנות: כמה פעמים בכל יום פתחת את החנות, פרס מסוים או סוג של פרסים. אם ביקשת עדכון במייל על פתיחת החנות, נשמר גם שביקשת ומתי.',
              'הזמנות: מי הזמין אותך, כמה הזמנות שיתפת, מי הצטרף דרכך וכמה מרגליות קיבלת על זה. אנחנו לא יודעים למי שלחת את ההזמנה.',
              'פידבק: מה שכתבת או סימנת, כולל איך נוח לך ללמוד, מאיזה מסך, ותמונת מצב של נתוני השימוש שלך באותו רגע.',
              'התחברות: מערכת ההתחברות של Supabase שומרת גם כתובת IP וסוג דפדפן, לצורכי אבטחה.',
            ],
          },
          {
            heading: 'למה אנחנו צריכים אותו',
            body: [
              'כדי להפעיל את החשבון, לשמור את ההתקדמות, להציג את החבורה, להבין איך משתמשים באפליקציה ולשפר אותה, ולטפל בפניות. אנחנו לא מוכרים מידע ולא משתמשים בו לפרסום.',
              'הנתונים על החנות עוזרים לנו להבין אילו פרסים מעניינים. מייל על פתיחת החנות נשלח רק למי שביקש, לכתובת של החשבון. אנחנו שולחים אותו בעצמנו, מתיבת המייל שלנו. אפשר לבטל בכל רגע, באותו מקום בחנות.',
              'אזור הזמן עוזר לשלוח את התזכורת בשעה הנכונה, ולא לשלוח בשבת ובחג. אפשר לכבות את התזכורות בכל רגע, בתפריט הפרופיל, ואז הכתובת הטכנית נמחקת.',
              'אין חובה בחוק למסור לנו מידע, והכול תלוי ברצונך. בלי מייל ושם, ובלי סיסמה או כניסה עם גוגל, אי אפשר לפתוח חשבון. התמונה, הרעיונות על הפרשה והפידבק הם לבחירתך.',
              'שימוש באפליקציה ללימוד תורה עשוי ללמד משהו על אמונה או על אורח חיים, ולכן אנחנו מתייחסים לכל המידע כאל מידע רגיש. אנחנו לא שואלים על זה, ולא מנסים להסיק מזה דבר.',
            ],
          },
          {
            heading: 'מי רואה את המידע',
            body: [
              'חברי החבורה שלך רואים את השם, התמונה, ההתקדמות, הרעיונות על הפרשה והלייקים שלך. אם הצטרפת דרך הזמנה, מי שהזמין אותך רואה שהצטרפת ואת שם התצוגה שלך. מנהלי האפליקציה רואים את כל המידע שמפורט כאן, חוץ מהסיסמה. תמונת הפרופיל נשמרת בכתובת אינטרנט פתוחה, ומי שיש לו את הקישור אליה יכול לראות אותה.',
              'ספקים שמפעילים בשבילנו את האפליקציה: Supabase, ששומרת את הנתונים בשרתים בגרמניה, ו-Cloudflare, שמאחסנת את האתר. הטקסטים נטענים מספריא. תזכורות עוברות דרך שירות ההתראות של יצרן הדפדפן או הטלפון, כמו Google או Apple. התוכן שלהן מוצפן. כמו בכל אתר, הספקים האלה מקבלים פרטים טכניים כמו כתובת IP. חלק מהם פועלים מחוץ לישראל, ולכן המידע נשמר ומעובד גם מחוץ לישראל.',
              'נמסור מידע לגורם אחר רק אם החוק יחייב אותנו.',
            ],
          },
          {
            heading: 'מה נשמר במכשיר',
            body: [
              'הדפדפן שומר את ההתחברות, ההתקדמות, ההגדרות, הטקסטים שכבר נטענו ואיך הגעת אלינו, כדי שהאפליקציה תעבוד מהר ונדע מי הזמין אותך. באייפון, מי שעובר להוספת האפליקציה למסך הבית כדי לקבל תזכורות מקבל גם עוגייה לשעה אחת, עם קוד חד פעמי שמחבר את האפליקציה החדשה לחשבון. אין אצלנו עוגיות פרסום או מעקב של חברות אחרות.',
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
            heading: 'מה נגיש באפליקציה',
            body: [
              'אפשר לשנות את גודל הפסוק ולהסתיר את טעמי המקרא, בהגדרות של מסך הלימוד.',
              'אפשר להגדיל את התצוגה בדפדפן.',
              'אפשר לעבור בין פסוקים גם בחיצי המקלדת, בלי החלקה.',
              'יש תיאורים לקוראי מסך בכפתורים, וחלק מהאנימציות נעצרות כשהמכשיר מוגדר להפחתת תנועה.',
            ],
          },
          {
            heading: 'איפה אנחנו עומדים',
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
    soonTitle: 'נעדכן אותך כשהחנות תיפתח!',
    soonBody:
      'החנות עוד לא פתוחה, ויש עוד הרבה פרסים בדרך.',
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

  chavura: {
    emptyHeading: 'לומדים יחד בחבורה',
    emptySubtitle:
      '״או חברותא או מיתותא״. קצת דרמטי, אבל ביחד באמת קל יותר.',
    localModeNotice: 'כדי ללמוד בחבורה צריך להתחבר',
    joinTab: 'יש לי קוד',
    createTab: 'חבורה חדשה',
    codeLabel: 'קוד החבורה',
    joinBtn: 'להצטרף לחבורה',
    joiningBtn: 'מצטרפים...',
    groupNameLabel: 'שם החבורה',
    groupNamePlaceholder: 'למשל: חבורת בית המדרש',
    dedicationLabel: 'הקדשת הלימוד',
    dedicationPlaceholder: 'לעילוי נשמת, לרפואת, להצלחת',
    studyTimeLabel: 'מתי לומדים?',
    studyTimePlaceholder: '21:00',
    createBtn: 'לפתוח חבורה',
    creatingBtn: 'פותחים...',
    welcomeJoinedToast: (name: string) => `איזה כיף, הצטרפת לחבורת ${name}!`,
    welcomeCreatedToast: (name: string) => `חבורת ${name} יוצאת לדרך!`,
    leftGroupToast: 'יצאת מהחבורה. עם הקוד תמיד אפשר לחזור.',
    errors: {
      groupNotFound: 'לא מצאנו חבורה עם הקוד הזה. כדאי לבדוק אותו שוב.',
      groupFull: 'החבורה כבר מלאה (עד 10 חברים).',
      alreadyInGroup: 'כבר יש לך חבורה. כדי לעבור לאחרת צריך קודם לעזוב אותה.',
      invalidCode: 'בקוד יש 6 תווים. נראה שחסר משהו.',
      invalidGroupName: 'בשם של חבורה יש בין 2 ל-40 תווים.',
      generic: 'זה לא הצליח. כדאי לנסות שוב.',
    },

    incomingEncourage: (senderName: string) =>
      `קיבלת שכוייח מ${senderName}!`,
    incomingShkoyachPopup: (senderName: string) =>
      `קיבלת שכוייח מ${senderName}!`,
    shkoyachPopupDismissAria: 'סגירת התראת שכוייח',
    dismissBannerAria: 'סגירת התראה',

    inviteAria: 'הזמנה לחבורה',
    inviteCodeTitle: 'קוד הזמנה לחבורה',
    copyCodeBtn: 'העתקת הקוד',
    copiedCodeBtn: 'הקוד הועתק',
    whatsappInviteBtn: 'הזמנה בוואטסאפ',
    whatsappInviteText: (groupName: string, code: string, joinUrl: string) =>
      `בא לך ללמוד איתנו בחבורת ״${groupName}״? בלשמה לומדים קצת בכל יום, ועד שבת מסיימים את הפרשה.\nקוד החבורה: ${code}\nלהצטרפות: ${joinUrl}`,

    editGroupAria: 'עריכת פרטי החבורה',
    editGroupTitle: 'עריכת פרטי החבורה',
    saveGroupBtn: 'שמירה',
    savingGroupBtn: 'שומר...',
    groupUpdatedToast: 'פרטי החבורה עודכנו.',

    leaveGroupAria: 'עזיבת החבורה',
    leaveGroupBtn: 'עזיבת החבורה',
    leaveConfirmPrompt: 'לעזוב את החבורה?',
    leaveConfirmYes: 'כן, לעזוב',
    leavingBtn: 'עוזבים...',
    cancelBtn: 'ביטול',
    closeModalBtn: 'סגירה',

    treasureParashaTitle: (parashaName: string) => `אוצר פרשת ${parashaName}`,
    treasureExplainBody: (target: number, bonusPearls: number) =>
      `״טובים השנים מן האחד״. כשהחבורה מגיעה יחד ל-${target} עליות האוצר נפתח, וכל מי שלמד השבוע מקבל ${bonusPearls} מרגליות.`,
    treasureChestTapAria: 'אוצר החבורה, להסבר או לפתיחה',
    treasureProgressAria: 'התקדמות אוצר החבורה השבועי',
    treasureRatio: (done: number, target: number) =>
      `\u2066${done} / ${target}\u2069`,
    treasureWeeklyLabel: (done: number, target: number) =>
      `${done} מתוך ${target} עליות השבוע`,
    openTreasureHeroBtn: 'לפתוח את האוצר',
    openingTreasureBtn: 'פותחים...',
    needOneAliyahHint: 'עלייה אחת שלך, והאוצר נפתח',
    memberAliyotAria: (done: number) => `${done} מתוך 7 עליות`,
    treasureClaimedBadge: 'האוצר של השבוע כבר אצלך',

    leaderBadge: 'ראש חבורה',
    studyingNowTooltip: 'באמצע לימוד',
    studyingCallTooltip: 'באמצע לימוד. זה הזמן להתקשר וללמוד יחד',
    studyingCallAria: (name: string) =>
      `${name} באמצע לימוד. זה הזמן להתקשר וללמוד יחד`,
    encourageBtn: 'שכוייח',
    shkoyachPartyLine: 'אפילו משה רבנו קיבל רק אחד!',
    shkoyachCount: (count: number) => `\u2066×${count}\u2069`,
    sendShkoyachAria: (memberName: string) => `שליחת שכוייח ל${memberName}`,
    sentBtn: 'נשלח',
    sentActionToast: (friendName: string) => `שכוייח נשלח ל${friendName}`,
    sendAlsoWhatsappBtn: 'שליחה גם בוואטסאפ',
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
    writeIdeaBtn: 'לכתוב רעיון על הפרשה',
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

    writerNewTitle: 'הרעיון שלך על הפרשה',
    writerEditTitle: 'עריכת הרעיון שלך',
    writerPlaceholder: 'פסוק שתפס אותך, שאלה שנשארה, או משהו לשולחן שבת...',
    writerRewardPill: (pearls: number) => `+${pearls} מרגליות`,
    writerCharCounter: (len: number, max: number) =>
      `\u2066${len}/${max}\u2069`,
    publishBtn: 'לפרסם לחבורה',
    updateNoteBtn: 'שמירה',
    confirmPublishPrompt: 'לפרסם לכל החבורה?',
    confirmPublishYes: 'כן, לפרסם',
    backToEditBtn: 'חזרה לעריכה',
    publishingBtn: 'מפרסמים...',
    notePublishedToast: 'הרעיון שלך אצל כולם. ״אי אפשר לבית המדרש בלא חידוש״.',
    noteUpdatedToast: 'הרעיון עודכן.',
    noteDeletedToast: 'הרעיון נמחק.',
    closeWriterAria: 'סגירת עורך הרעיון',
  },

  study: {
    exitAria: 'יציאה למסלול',
    settingsAria: 'הגדרות לימוד',
    progressAria: 'התקדמות בלימוד',
    progressValue: (round: number, verse: number, total: number) =>
      `סבב ${round}, פסוק ${verse} מתוך ${total}`,
    verseProgressCounter: (current: number, total: number) =>
      `\u2066${current} / ${total}\u2069`,
    verseBadge: (verseNum: number) => `פסוק ${toHebrewNumeral(verseNum)}`,
    chapterVerseBadge: (chapter: number, verseNum: number) =>
      `פרק ${toHebrewNumeral(chapter)} פסוק ${toHebrewNumeral(verseNum)}`.replace(/[׳״]/g, ''),
    translations: {
      onkelos: 'אונקלוס',
      rashi: 'רש״י',
      en: 'אנגלית',
    } as Record<TranslationMode, string>,
    drawerHeadingByMode: {
      onkelos: 'תרגום אונקלוס',
      rashi: 'פירוש רש״י',
      en: 'English',
    } as Record<TranslationMode, string>,
    settings: {
      title: 'הגדרות לימוד',
      translationLabel: 'מה לומדים עם הפסוק:',
      fontSizeLabel: 'גודל הכתב',
      fontSmaller: 'להקטין את הכתב',
      fontLarger: 'להגדיל את הכתב',
      fontSizeAria: (step: number, total: number) => `גודל ${step} מתוך ${total}`,
      taamimLabel: 'טעמי המקרא',
      soundLabel: 'צלילים',
    },
    lockedHint: 'כדי להמשיך, פותחים את התרגום',
    noOnkelos: 'אין כאן תרגום אונקלוס',
    noRashi: 'על הפסוק הזה רש״י שתק',
    noEnglish: 'אין כאן תרגום לאנגלית',
    nextBtn: 'הבא',
    toQuizBtn: 'לחידון',
    prevBtn: 'הקודם',
    loadingStep: 'גוללים למקום הנכון...',
    round2BurstTitle: 'ועכשיו, פעם שנייה',
  },

  quiz: {
    headerCounter: (current: number, total: number) =>
      `שאלה ${current} מתוך ${total}`,
    loadingQuiz: 'מכינים לך שאלות...',
    fillBlankPrompt: 'איזו מילה חסרה בפסוק?',
    matchTranslationPrompt: 'איזה תרגום מתאים לפסוק?',
    matchContinuationPrompt: 'איך הפסוק ממשיך?',
    binaryOrderPrompt: 'איזה פסוק הופיע קודם בעלייה?',
    optionCardA: 'פסוק א',
    optionCardB: 'פסוק ב',
    curatedBinaryBadgeA: 'א׳',
    curatedBinaryBadgeB: 'ב׳',
    blankToken: '______',
    progressAria: 'התקדמות בחידון',
    checkBtn: 'בדיקה',
    correctCaption: 'נכון!',
    wrongCaption: 'לא בדיוק.',
    continueBtn: 'הבא',
    finishQuizBtn: 'לסיכום העלייה',
  },

  victory: {
    aliyahCompletedTitle: (aliyahName: string) => `סיימת את עליית ${aliyahName}!`,
    cheerTitle: 'חזק ואמץ!',
    reviewTitle: 'כבר אמרו חז״ל: פעם מאה ואחת היא לא כמו פעם מאה.',
    firstOfDayTitle: 'עוד יום של לימוד!',
    collectedOne: 'אספת מרגלית אחת',
    collectedMany: (count: number) => `אספת ${count} מרגליות`,
    collectedPearlsLine: (count: number): string =>
      count === 1 ? HE.victory.collectedOne : HE.victory.collectedMany(count),
    streakEarnedPill: '+ להבה',
    collectingBtn: 'אוספים מרגליות...',
    returnToPathBtn: 'חזרה למסלול',
  },

  parashaChest: {
    title: 'אוצר הפרשה נפתח',
    subtitle: '״חזק חזק ונתחזק!״ כל שבע העליות מאחוריך.',
    buildupLabel: 'פותחים את האוצר...',
    bonusTally: (bonus: number) => `+${bonus} מרגליות`,
    collectBtn: 'לאסוף את האוצר',
    collectingBtn: 'אוספים...',
  },

  chavuraChest: {
    title: 'אוצר החבורה נפתח',
    subtitle: 'הגעתם לזה ביחד.',
    buildupLabel: 'פותחים את האוצר...',
    bonusTally: (bonus: number) => `+${bonus} מרגליות`,
    collectBtn: 'לאסוף את האוצר',
    collectingBtn: 'אוספים...',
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
      texts: 'טקסטים',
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
    textsTab: {
      intro:
        'כאן משנים כל טקסט שרואים באפליקציה. שינוי שנשמר מגיע לכולם בפעם הבאה שהאפליקציה נפתחת, בלי עדכון גרסה. שינוי במסמכים המשפטיים מעדכן לבד את התאריך שלהם.',
      searchPlaceholder: 'חיפוש מילה או משפט',
      sectionLabel: 'אזור באפליקציה',
      allSections: 'כל האזורים',
      onlyEdited: (count: number) => `רק מה ששינינו (${count})`,
      empty: 'לא מצאנו טקסט כזה',
      loading: 'הטקסטים בדרך...',
      loadError: 'לא הצלחנו לטעון את השינויים, ולכן אי אפשר לערוך כרגע.',
      retryBtn: 'לנסות שוב',
      editedTag: 'שונה',
      originalLabel: 'הנוסח המקורי:',
      tokensHint: (tokens: string) =>
        `מתחלף לבד, צריך להישאר בטקסט: ${tokens}`,
      saveBtn: 'שמירה',
      savingBtn: 'שומרים...',
      cancelBtn: 'ביטול',
      restoreBtn: 'חזרה לנוסח המקורי',
      saved: 'נשמר. זה הנוסח שכולם יראו.',
      restored: 'חזרנו לנוסח המקורי.',
      errors: {
        empty: 'הטקסט ריק. כדאי לכתוב משהו או לחזור לנוסח המקורי.',
        tokens: (tokens: string) => `חסר בטקסט: ${tokens}`,
        unknownToken: (tokens: string) =>
          `אין דבר כזה שמתחלף לבד: ${tokens}`,
        failed: 'זה לא נשמר. כדאי לנסות שוב.',
      },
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
      reminders: {
        title: 'תזכורות',
        onNow: 'תזכורות דולקות, כרגע',
        offered: 'אנשים שפתחו את ההצעה',
        turnedOn: 'הדליקו',
        turnedOff: 'כיבו',
        blocked: 'סירבו לשאלה של הטלפון',
        homeScreen: 'אייפון: עברו להוספה למסך הבית',
        resumed: 'אייפון: חזרו משם והמשיכו',
        sent: 'תזכורות שנשלחו',
        opened: 'תזכורות שנלחצו',
        studied: 'תזכורות שאחריהן למדו באותו יום',
      },
      firstStudyTitle: 'אחרי הלימוד הראשון',
      firstStudyCount: (count: number) =>
        count === 1 ? 'תשובה אחת' : `${count} תשובות`,
      firstStudyEmpty: 'עוד לא ענו בתאריכים האלה.',
      firstStudyError: 'התשובות לא נטענו.',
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

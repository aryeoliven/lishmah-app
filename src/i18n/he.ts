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
  tagline: 'שניים מקרא ואחד תרגום, קצת בכל יום',

  setupNotice: {
    badge: 'הגדרת סביבה',
    title: 'חיבור הענן ממתין להגדרה',
    body: 'הוסף קובץ .env עם VITE_SUPABASE_URL ו-VITE_SUPABASE_ANON_KEY (לפי .env.example) כדי להפעיל התחברות וסנכרון ענן.',
    continueLocalBtn: 'המשך במצב מקומי',
  },

  auth: {
    invitedPill: 'מחכים לך בחבורה! נשאר רק להתחבר',
    signInTab: 'התחברות',
    signUpTab: 'הרשמה',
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
    flamesWalletLabel: 'להבות',
    streakWalletLabel: 'רצף',
    pearlsWalletLabel: 'מרגליות',
    installAppBtn: 'הוספה למסך הבית',
    installIosHint: 'באייפון: לוחצים על שיתוף, ואז על ״הוסף למסך הבית״',
    soundAndMusicLabel: 'צלילים ומוזיקה',
    musicLabel: 'מוזיקת רקע',
    sfxLabel: 'צלילים',
    soundOnLabel: 'פעיל',
    soundOffLabel: 'כבוי',
    signOutBtn: 'התנתקות',
  },

  stats: {
    streakAria: 'רצף התמדה',
    pearlsAria: 'קופת המרגליות',
    audioControlsAria: 'הגדרות שמע ומוזיקה',
    soundMuteAria: 'השתק צלילים ומוזיקה',
    soundUnmuteAria: 'הפעל צלילים ומוזיקה',
    musicToggleLabel: 'מוזיקת רקע',
    sfxToggleLabel: 'צלילים',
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
    flamesWalletLine: (flames: number) => `להבות בקופה: ${flames}`,
    streakPopoverDesc: '״עשה תורתך קבע״. כל יום של לימוד מוסיף להבה, ושבת לא שוברת את הרצף.',
    pearlsPopoverTitle: (pearls: number) => `המרגליות שלך: ${pearls}`,
    pearlsPopoverDesc: '״יקרה היא מפנינים״. מרגליות מקבלים על עליות, חידונים ואוצר הפרשה, ובקרוב קונים בהן פרסים בחנות.',
  },

  banner: {
    parashaPrefix: 'פרשת',
    openArchiveAria: 'בחירת פרשה מהפרשות הקודמות',
    pastParashaBadge: 'פרשה קודמת',
    returnToCurrentWeekBtn: 'חזרה לפרשת השבוע',
    fallbackBadge: 'אין חיבור כרגע',
    loadingParasha: 'הפרשה בדרך...',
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
      `״יגעת ומצאת? תאמין!״ הפרשה מחולקת לשבע עליות, שבעה חלקים קצרים. אחרי השביעית התיבה נפתחת, ומקבלים ${bonusPearls} מרגליות.`,
    treasurePopoverCloseBtn: 'סגירה',
    treasurePopoverCloseAria: 'סגירת חלון אוצר הפרשה',
    treasureTapCallout: 'לפתוח את אוצר הפרשה',
    treasureUnlockedStatus: 'אוצר הפרשה כבר אצלך',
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
    emptySubtitle:
      '״או חברותא או מיתותא״. קצת דרמטי, אבל ביחד באמת קל יותר.',
    localModeNotice: 'כדי ללמוד בחבורה צריך להתחבר',
    joinTab: 'יש לי קוד',
    createTab: 'חבורה חדשה',
    codeLabel: 'קוד החבורה',
    codePlaceholder: 'ABCDEF',
    joinBtn: 'להצטרף לחבורה',
    joiningBtn: 'מצטרפים...',
    groupNameLabel: 'שם החבורה',
    groupNamePlaceholder: 'למשל: חבורת בית המדרש',
    dedicationLabel: 'הקדשת הלימוד',
    dedicationPlaceholder: 'לעילוי נשמת / לרפואת / להצלחת...',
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
      onkelos: 'לקרוא אונקלוס',
      rashi: 'לקרוא רש״י',
      en: 'לקרוא אנגלית',
    } as Record<TranslationMode, string>,
    hideTranslationByMode: {
      onkelos: 'לסגור אונקלוס',
      rashi: 'לסגור רש״י',
      en: 'לסגור אנגלית',
    } as Record<TranslationMode, string>,
    settings: {
      title: 'הגדרות לימוד',
      translationLabel: 'מה לומדים עם הפסוק',
      fontSizeLabel: 'גודל הכתב',
      fontSmaller: 'א-',
      fontLarger: 'א+',
      taamimLabel: 'טעמי המקרא',
      soundLabel: 'צלילי ממשק',
      on: 'פעיל',
      off: 'כבוי',
    },
    lockedHint: 'כדי להמשיך, פותחים את התרגום',
    noOnkelos: 'אין כאן תרגום אונקלוס',
    noRashi: 'על הפסוק הזה רש״י שתק',
    noEnglish: 'אין כאן תרגום לאנגלית',
    nextBtn: 'הבא',
    toQuizBtn: 'לחידון',
    prevAria: 'הקודם',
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
    continueBtn: 'המשך',
    finishQuizBtn: 'לסיכום העלייה',
  },

  victory: {
    aliyahCompletedTitle: (aliyahName: string) => `סיימת את עליית ${aliyahName}!`,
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
        'כאן משנים כל טקסט שרואים באפליקציה. שינוי שנשמר מגיע לכולם בפעם הבאה שהאפליקציה נפתחת, בלי עדכון גרסה.',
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

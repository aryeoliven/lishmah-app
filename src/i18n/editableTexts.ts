import { HE } from './he';

/**
 * Every text the admins can edit in the admin panel, by screen. A new text
 * that users see gets a row here. Left out on purpose: the admin panel, screen
 * reader texts, the sign-up consent sentence and the app name.
 */

type TextPath<T, P extends string = ''> = {
  [K in keyof T & (string | number)]: T[K] extends string
    ? `${P}${K}`
    : T[K] extends (...args: never[]) => string
    ? `${P}${K}`
    : T[K] extends readonly unknown[]
    ? never
    : T[K] extends object
    ? TextPath<T[K], `${P}${K}.`>
    : never;
}[keyof T & (string | number)];

/** Path in HE, where the text appears, and a name for each value it receives */
type Row = [
  path: TextPath<Omit<typeof HE, 'admin' | 'setupNotice'>>,
  where: string,
  ...tokens: string[]
];

export interface EditableText {
  path: string;
  where: string;
  tokens: string[];
}

export interface TextSection {
  title: string;
  texts: EditableText[];
}

const section = (title: string, rows: Row[]): TextSection => ({
  title,
  texts: rows.map(([path, where, ...tokens]) => ({ path, where, tokens })),
});

const prizeTexts = Object.entries(HE.shop.prizes).flatMap(([id, prize]) => {
  const row = (key: string, where: string): EditableText => ({
    path: `shop.prizes.${id}.${key}`,
    where: `${prize.name}: ${where}`,
    tokens: [],
  });
  return [
    row('name', 'שם הפרס'),
    row('brand', 'המותג'),
    row('wink', 'הקריצה'),
    row('text', 'התיאור'),
    ...prize.details.flatMap((_, i) => [
      row(`details.${i}.0`, `פרט ${i + 1}, כותרת`),
      row(`details.${i}.1`, `פרט ${i + 1}, תוכן`),
    ]),
  ];
});

/** Every title, heading and paragraph of the terms, privacy and accessibility */
const legalSections = Object.entries(HE.legal.docs).map(
  ([id, doc]): TextSection => ({
    title: `מסמכים: ${doc.title}`,
    texts: [
      { path: `legal.docs.${id}.title`, where: 'שם המסמך', tokens: [] },
      ...doc.sections.flatMap(({ heading, body }, s) => {
        const path = `legal.docs.${id}.sections.${s}`;
        return [
          { path: `${path}.heading`, where: `פרק ${s + 1}: כותרת`, tokens: [] },
          ...body.map((_, p) => ({
            path: `${path}.body.${p}`,
            where: `${heading}: פסקה ${p + 1}`,
            tokens: [],
          })),
        ];
      }),
    ],
  })
);

/**
 * Not shown in the panel: `saveText` sets it whenever a legal text changes. It
 * is also the version that each sign-up accepts.
 */
export const LEGAL_DATE_TEXT: EditableText = {
  path: 'legal.updatedDate',
  where: '',
  tokens: [],
};

export const TEXT_SECTIONS: TextSection[] = [
  section('המסלול והאוצר', [
    ['nav.path', 'תפריט תחתון: הלימוד'],
    ['nav.group', 'תפריט תחתון: החבורה'],
    ['nav.shop', 'תפריט תחתון: החנות'],
    ['banner.parashaPrefix', 'לפני שם הפרשה'],
    ['banner.loadingParasha', 'טעינת הפרשה'],
    ['banner.fallbackBadge', 'כשאין חיבור'],
    ['offline.kicker', 'מסך בלי חיבור: כותרת קטנה'],
    ['offline.title', 'מסך בלי חיבור: כותרת'],
    ['offline.body', 'מסך בלי חיבור: הסבר'],
    ['offline.bodyNothingSaved', 'מסך בלי חיבור: כשאין פרשה שמורה'],
    ['offline.continueBtn', 'מסך בלי חיבור: כפתור'],
    ['offline.retryBtn', 'מסך בלי חיבור: קישור'],
    ['banner.pastParashaBadge', 'תגית בפרשה קודמת'],
    ['banner.returnToCurrentWeekBtn', 'כפתור בפרשה קודמת'],
    ['steps.todayPointer', 'העיגול של היום'],
    ['steps.unlocksTomorrow', 'יום שעוד נעול'],
    ['steps.unlocksOnDay', 'יום שעוד נעול', 'יום'],
    ['steps.studyTodayBtn', 'הכפתור הצהוב'],
    ['steps.studyDayBtn', 'הכפתור הצהוב בפרשה קודמת', 'יום'],
    ['steps.catchUpBtn', 'הכפתור הצהוב, כשנשאר יום להשלים', 'יום'],
    ['steps.doneForToday', 'אחרי הלימוד: תחילת השורה, כשאין מה להשלים'],
    ['steps.dayOpensTomorrow', 'אחרי הלימוד: מה נפתח מחר', 'יום'],
    ['steps.nextOpensTomorrow', 'אחרי הלימוד, בשבת'],
    ['steps.nextOpensSunday', 'אחרי הלימוד, ביום שישי'],
    ['steps.aliyot.1.label', 'שם העלייה הראשונה'],
    ['steps.aliyot.2.label', 'שם העלייה השנייה'],
    ['steps.aliyot.3.label', 'שם העלייה השלישית'],
    ['steps.aliyot.4.label', 'שם העלייה הרביעית'],
    ['steps.aliyot.5.label', 'שם העלייה החמישית'],
    ['steps.aliyot.6.label', 'שם העלייה השישית'],
    ['steps.aliyot.7.label', 'שם העלייה השביעית'],
    ['steps.treasureTitle', 'חלון אוצר הפרשה: כותרת'],
    ['steps.treasureLockedHeading', 'חלון אוצר הפרשה: שורה גדולה'],
    ['steps.treasureLockedPopoverBody', 'חלון אוצר הפרשה: הסבר', 'מספר מרגליות'],
    ['steps.treasurePopoverCloseBtn', 'חלון אוצר הפרשה: כפתור'],
    ['steps.treasureTapCallout', 'ליד התיבה, כשהיא מוכנה'],
    ['steps.treasureUnlockedStatus', 'ליד התיבה, אחרי האיסוף'],
    ['parashaChest.buildupLabel', 'אוצר הפרשה, לפני שנפתח'],
    ['parashaChest.title', 'אוצר הפרשה נפתח: כותרת'],
    ['parashaChest.subtitle', 'אוצר הפרשה נפתח: שורה שנייה'],
    ['parashaChest.bonusTally', 'אוצר הפרשה נפתח: מרגליות', 'מספר מרגליות'],
    ['parashaChest.collectBtn', 'אוצר הפרשה נפתח: כפתור'],
    ['parashaChest.collectingBtn', 'אוצר הפרשה: בזמן האיסוף'],
  ]),
  section('פרשות קודמות', [
    ['archive.title', 'כותרת'],
    ['archive.subtitle', 'שורת הסבר'],
    ['archive.thisWeekBadge', 'תגית הפרשה הנוכחית'],
    ['archive.loadingInitial', 'טעינה'],
    ['archive.loadMoreBtn', 'כפתור'],
    ['archive.loadingMoreBtn', 'כפתור, בזמן טעינה'],
    ['archive.noMoreParashiot', 'סוף הרשימה'],
  ]),
  section('רצף ומרגליות', [
    ['stats.streakTitle', 'רצף: כותרת קטנה'],
    ['stats.streakStudiedToday', 'רצף: אחרי לימוד היום'],
    ['stats.continueBtn', 'רצף: כפתור'],
    ['stats.streakNone', 'רצף: כשהוא אפס'],
    ['stats.streakOne', 'רצף: יום אחד'],
    ['stats.streakMany', 'רצף: כמה ימים', 'מספר ימים'],
    ['stats.longestStreakBadge', 'רצף: תגית השיא', 'מספר ימים'],
    ['stats.streakPopoverDesc', 'רצף: לפני הלימוד של היום'],
    ['stats.pearlsPopoverTitle', 'מרגליות: כותרת', 'מספר מרגליות'],
    ['stats.pearlsPopoverDesc', 'מרגליות: הסבר'],
  ]),
  section('מסך הלימוד', [
    ['study.loadingStep', 'טעינה'],
    ['study.drawerHeadingByMode.onkelos', 'כותרת מעל אונקלוס'],
    ['study.drawerHeadingByMode.rashi', 'כותרת מעל רש״י'],
    ['study.drawerHeadingByMode.en', 'כותרת מעל האנגלית'],
    ['study.lockedHint', 'רמז כשהתרגום עוד סגור'],
    ['study.noOnkelos', 'כשאין אונקלוס'],
    ['study.noRashi', 'כשאין רש״י'],
    ['study.noEnglish', 'כשאין אנגלית'],
    ['study.round2BurstTitle', 'מעבר לקריאה השנייה'],
    ['study.nextBtn', 'כפתור לפסוק הבא'],
    ['study.prevBtn', 'קישור לפסוק הקודם'],
    ['study.toQuizBtn', 'כפתור בסוף הפסוקים'],
    ['study.settings.title', 'הגדרות: כותרת'],
    ['study.settings.translationLabel', 'הגדרות: בחירת תרגום'],
    ['study.translations.onkelos', 'הגדרות: שם התרגום'],
    ['study.translations.rashi', 'הגדרות: שם התרגום'],
    ['study.translations.en', 'הגדרות: שם התרגום'],
    ['study.settings.fontSizeLabel', 'הגדרות: גודל הכתב'],
    ['study.settings.taamimLabel', 'הגדרות: טעמים'],
    ['study.settings.soundLabel', 'הגדרות: צלילים'],
  ]),
  section('חידון וסיום עלייה', [
    ['quiz.loadingQuiz', 'טעינה'],
    ['quiz.headerCounter', 'מונה השאלות', 'מספר השאלה', 'כמה שאלות'],
    ['quiz.fillBlankPrompt', 'שאלת השלמת מילה'],
    ['quiz.matchTranslationPrompt', 'שאלת התאמת תרגום'],
    ['quiz.matchContinuationPrompt', 'שאלת המשך הפסוק'],
    ['quiz.binaryOrderPrompt', 'שאלת סדר הפסוקים'],
    ['quiz.optionCardA', 'סדר הפסוקים: תשובה ראשונה'],
    ['quiz.optionCardB', 'סדר הפסוקים: תשובה שנייה'],
    ['quiz.checkBtn', 'כפתור אחרי בחירת תשובה'],
    ['quiz.correctCaption', 'תשובה נכונה'],
    ['quiz.wrongCaption', 'תשובה לא נכונה'],
    ['quiz.continueBtn', 'כפתור לשאלה הבאה'],
    ['quiz.finishQuizBtn', 'כפתור בסוף החידון'],
    ['victory.aliyahCompletedTitle', 'סיום: כותרת', 'שם העלייה'],
    ['victory.cheerTitle', 'סיום: שורה גדולה'],
    ['victory.collectedOne', 'סיום: מרגלית אחת'],
    ['victory.collectedMany', 'סיום: כמה מרגליות', 'מספר מרגליות'],
    ['victory.firstOfDayTitle', 'סיום: לימוד ראשון באותו יום'],
    ['victory.reviewTitle', 'סיום: חזרה על עלייה שכבר נלמדה'],
    ['victory.streakEarnedPill', 'סיום: תגית הלהבה'],
    ['victory.collectingBtn', 'סיום: בזמן האיסוף'],
    ['victory.returnToPathBtn', 'סיום: כפתור'],
  ]),
  section('חבורה', [
    ['chavura.emptyHeading', 'בלי חבורה: כותרת'],
    ['chavura.emptySubtitle', 'בלי חבורה: שורה שנייה'],
    ['chavura.localModeNotice', 'בלי חשבון'],
    ['chavura.joinTab', 'לשונית הצטרפות'],
    ['chavura.createTab', 'לשונית פתיחה'],
    ['chavura.codeLabel', 'הצטרפות: שדה הקוד'],
    ['chavura.joinBtn', 'הצטרפות: כפתור'],
    ['chavura.joiningBtn', 'הצטרפות: בזמן המתנה'],
    ['chavura.groupNameLabel', 'פתיחה: שם החבורה'],
    ['chavura.groupNamePlaceholder', 'פתיחה: דוגמה לשם'],
    ['chavura.dedicationLabel', 'פתיחה: הקדשה'],
    ['chavura.dedicationPlaceholder', 'פתיחה: דוגמה להקדשה'],
    ['chavura.studyTimeLabel', 'פתיחה: שעת לימוד'],
    ['chavura.createBtn', 'פתיחה: כפתור'],
    ['chavura.creatingBtn', 'פתיחה: בזמן המתנה'],
    ['chavura.welcomeJoinedToast', 'אחרי הצטרפות', 'שם החבורה'],
    ['chavura.welcomeCreatedToast', 'אחרי פתיחה', 'שם החבורה'],
    ['chavura.inviteAria', 'מתחת לרשימת הלומדים: הזמנה'],
    ['chavura.editGroupAria', 'בתחתית המסך: עריכה'],
    ['chavura.leaveGroupBtn', 'בתחתית המסך: עזיבה'],
    ['ui.optional', 'ליד שדה שאפשר לדלג עליו'],
    ['chavura.inviteCodeTitle', 'הזמנה: כותרת'],
    ['chavura.copyCodeBtn', 'הזמנה: העתקת הקוד'],
    ['chavura.copiedCodeBtn', 'הזמנה: אחרי ההעתקה'],
    ['chavura.whatsappInviteBtn', 'הזמנה: כפתור'],
    ['chavura.whatsappInviteText', 'הזמנה: ההודעה בוואטסאפ', 'שם החבורה', 'קוד', 'קישור'],
    ['chavura.editGroupTitle', 'עריכת החבורה: כותרת'],
    ['chavura.saveGroupBtn', 'עריכת החבורה: כפתור'],
    ['chavura.savingGroupBtn', 'עריכת החבורה: בזמן שמירה'],
    ['chavura.groupUpdatedToast', 'עריכת החבורה: אחרי שמירה'],
    ['chavura.leaveConfirmPrompt', 'עזיבה: שאלה'],
    ['chavura.leaveConfirmYes', 'עזיבה: אישור'],
    ['chavura.leavingBtn', 'עזיבה: בזמן המתנה'],
    ['chavura.cancelBtn', 'עזיבה: ביטול'],
    ['chavura.leftGroupToast', 'אחרי עזיבה'],
    ['chavura.treasureParashaTitle', 'אוצר החבורה: כותרת', 'שם הפרשה'],
    ['chavura.treasureExplainBody', 'אוצר החבורה: הסבר', 'מספר עליות', 'מספר מרגליות'],
    ['chavura.closeModalBtn', 'אוצר החבורה: סגירה'],
    ['chavura.treasureWeeklyLabel', 'אוצר החבורה: התקדמות', 'כמה נלמדו', 'כמה צריך'],
    ['chavura.openTreasureHeroBtn', 'אוצר החבורה: כפתור'],
    ['chavura.openingTreasureBtn', 'אוצר החבורה: בזמן פתיחה'],
    ['chavura.needOneAliyahHint', 'אוצר החבורה: מי שעוד לא למד השבוע'],
    ['chavura.treasureClaimedBadge', 'אוצר החבורה: אחרי האיסוף'],
    ['chavuraChest.buildupLabel', 'אוצר החבורה, לפני שנפתח'],
    ['chavuraChest.title', 'אוצר החבורה נפתח: כותרת'],
    ['chavuraChest.subtitle', 'אוצר החבורה נפתח: שורה שנייה'],
    ['chavuraChest.bonusTally', 'אוצר החבורה נפתח: מרגליות', 'מספר מרגליות'],
    ['chavuraChest.collectBtn', 'אוצר החבורה נפתח: כפתור'],
    ['chavuraChest.collectingBtn', 'אוצר החבורה: בזמן האיסוף'],
    ['chavura.studyingNowTooltip', 'חבר שלומד עכשיו'],
    ['chavura.studyingCallTooltip', 'חבר שלומד עכשיו: הזמנה להתקשר'],
    ['chavura.shkoyachPartyLine', 'שכוייח: אחרי הרבה לחיצות'],
    ['chavura.sentActionToast', 'שכוייח: אחרי השליחה', 'שם'],
    ['chavura.sendAlsoWhatsappBtn', 'שכוייח: שליחה גם בוואטסאפ'],
    ['chavura.incomingShkoyachPopup', 'שכוייח: מי שקיבל רואה', 'שם'],
    ['chavura.parashaIdeaHeading', 'רעיונות: כותרת'],
    ['chavura.writeIdeaBtn', 'רעיונות: כפתור כתיבה'],
    ['chavura.shkoyachBtn', 'רעיונות: כפתור שכוייח'],
    ['chavura.writerNewTitle', 'כתיבת רעיון: כותרת'],
    ['chavura.writerEditTitle', 'עריכת רעיון: כותרת'],
    ['chavura.writerPlaceholder', 'כתיבת רעיון: רמז בשדה'],
    ['chavura.writerRewardPill', 'כתיבת רעיון: מרגליות', 'מספר מרגליות'],
    ['chavura.publishBtn', 'כתיבת רעיון: כפתור'],
    ['chavura.updateNoteBtn', 'עריכת רעיון: כפתור'],
    ['chavura.confirmPublishPrompt', 'לפני פרסום: שאלה'],
    ['chavura.confirmPublishYes', 'לפני פרסום: אישור'],
    ['chavura.backToEditBtn', 'לפני פרסום: חזרה'],
    ['chavura.publishingBtn', 'בזמן פרסום'],
    ['chavura.notePublishedToast', 'אחרי פרסום'],
    ['chavura.noteUpdatedToast', 'אחרי עריכה'],
    ['chavura.todayLabel', 'תאריך הרעיון'],
    ['chavura.yesterdayLabel', 'תאריך הרעיון'],
    ['chavura.errors.groupNotFound', 'שגיאה: קוד לא נמצא'],
    ['chavura.errors.groupFull', 'שגיאה: חבורה מלאה'],
    ['chavura.errors.alreadyInGroup', 'שגיאה: כבר בחבורה'],
    ['chavura.errors.invalidCode', 'שגיאה: קוד קצר'],
    ['chavura.errors.invalidGroupName', 'שגיאה: שם החבורה'],
    ['chavura.errors.generic', 'שגיאה כללית'],
  ]),
  section('הזמנת חברים', [
    ['invite.bannerTitle', 'בתפריט: שורה ראשונה'],
    ['invite.bannerBody', 'בתפריט: שורה שנייה', 'מספר מרגליות'],
    ['invite.openBtn', 'כפתור בחלון המרגליות', 'מספר מרגליות'],
    ['invite.title', 'כותרת'],
    ['invite.body', 'שורה שנייה'],
    ['invite.reward', 'שורת המרגליות', 'מספר מרגליות'],
    ['invite.targets.group', 'בחירה: לחבורה'],
    ['invite.targets.app', 'בחירה: רק לאפליקציה'],
    ['invite.whatsappBtn', 'כפתור ראשי'],
    ['invite.whatsappText', 'ההודעה בוואטסאפ', 'קישור'],
    ['invite.copyLinkBtn', 'העתקת קישור'],
    ['invite.copiedBtn', 'אחרי ההעתקה'],
    ['invite.copyFailed', 'כשההעתקה לא הצליחה'],
    ['invite.closeBtn', 'סגירה'],
    ['invite.joinedOne', 'הודעה: חבר אחד הצטרף', 'שם'],
    ['invite.joinedMany', 'הודעה: כמה חברים הצטרפו', 'מספר חברים'],
    ['invite.joinedPearls', 'הודעה: המרגליות', 'מספר מרגליות'],
  ]),
  section('פידבק', [
    ['feedback.openBtn', 'כותרת החלון, והשורה שפותחת אותו'],
    ['feedback.subtitle', 'הסבר'],
    ['feedback.types.note', 'סוג ההודעה'],
    ['feedback.types.request', 'סוג ההודעה'],
    ['feedback.types.complaint', 'סוג ההודעה'],
    ['feedback.messageLabel', 'שם השדה'],
    ['feedback.placeholder', 'רמז בשדה'],
    ['feedback.sendBtn', 'כפתור'],
    ['feedback.sendingBtn', 'בזמן שליחה'],
    ['feedback.sentTitle', 'אחרי שליחה: כותרת'],
    ['feedback.sentBody', 'אחרי שליחה: שורה שנייה'],
    ['feedback.errorBody', 'כשהשליחה לא הצליחה'],
    ['feedback.closeBtn', 'סגירה'],
  ]),
  section('החנות', [
    ['shop.title', 'כותרת'],
    ['shop.subtitle', 'שורה שנייה'],
    ['shop.categories.all', 'סינון'],
    ['shop.categories.workshops', 'סינון'],
    ['shop.categories.deals', 'סינון'],
    ['shop.categories.shabbat', 'סינון'],
    ['shop.categories.learning', 'סינון'],
    ['shop.categories.home', 'סינון'],
    ['shop.categories.treats', 'סינון'],
    ['shop.soonTitle', 'סוף העמוד: כותרת'],
    ['shop.soonBody', 'סוף העמוד: הסבר'],
    ['shop.notOpenNote', 'עמוד פרס: החנות סגורה'],
    ['shop.collectBtn', 'כפתור'],
    ['shop.notify.signUpBtn', 'עדכון במייל: כפתור'],
    ['shop.notify.done', 'עדכון במייל: אחרי הרשמה'],
    ['shop.notify.cancelBtn', 'עדכון במייל: ביטול'],
    ['shop.notify.error', 'עדכון במייל: שגיאה'],
  ]),
  { title: 'הפרסים בחנות', texts: prizeTexts },
  section('פרופיל', [
    ['account.localModeTag', 'תגית בלי חשבון'],
    ['account.changeAvatarBtn', 'תמונה'],
    ['account.uploadingAvatarBtn', 'תמונה: בזמן העלאה'],
    ['account.removeAvatarBtn', 'תמונה'],
    ['account.avatarUploadError', 'תמונה: שגיאה'],
    ['account.musicLabel', 'מוזיקה'],
    ['account.sfxLabel', 'צלילים'],
    ['account.installAppBtn', 'הוספה למסך הבית'],
    ['account.installIosHint', 'הוספה למסך הבית באייפון'],
    ['account.signOutBtn', 'יציאה מהחשבון'],
  ]),
  section('אודות', [
    ['about.openBtn', 'השורה שפותחת את החלון, בתפריט הפרופיל'],
    ['about.title', 'כותרת'],
    ['about.body', 'הטקסט'],
  ]),
  section('הרשמה והתחברות', [
    ['auth.welcomeKicker', 'מסך הפתיחה: כותרת קטנה'],
    ['auth.welcomeTitle', 'מסך הפתיחה: כותרת'],
    ['auth.welcomeBody', 'מסך הפתיחה: הסבר'],
    ['auth.welcomeQuote', 'מסך הפתיחה: הציטוט'],
    ['auth.welcomeQuoteSource', 'מסך הפתיחה: מקור הציטוט'],
    ['auth.welcomeEmailBtn', 'מסך הפתיחה: כפתור'],
    ['auth.welcomeGoogleBtn', 'מסך הפתיחה: כפתור גוגל'],
    ['auth.welcomeSignUpLink', 'מסך הפתיחה: קישור להרשמה'],
    ['auth.invitedPill', 'מי שהגיע מהזמנה'],
    ['auth.signInTab', 'לשונית'],
    ['auth.signUpTab', 'לשונית'],
    ['auth.continueWithGoogleBtn', 'טופס: כפתור גוגל'],
    ['auth.orDivider', 'הקו המפריד בין גוגל למייל'],
    ['auth.displayNameLabel', 'שדה השם'],
    ['auth.displayNamePlaceholder', 'רמז בשדה השם'],
    ['auth.emailLabel', 'שדה המייל'],
    ['auth.passwordLabel', 'שדה הסיסמה'],
    ['auth.passwordPlaceholder', 'רמז בשדה הסיסמה'],
    ['auth.newPasswordLabel', 'שדה סיסמה חדשה'],
    ['auth.signInBtn', 'כפתור התחברות'],
    ['auth.signUpBtn', 'כפתור הרשמה'],
    ['auth.loadingBtn', 'כפתור, בזמן המתנה'],
    ['auth.confirmEmailSent', 'אחרי הרשמה'],
    ['auth.forgotPasswordLink', 'קישור לאיפוס סיסמה'],
    ['auth.forgotTitle', 'איפוס סיסמה: כותרת'],
    ['auth.forgotSubtitle', 'איפוס סיסמה: הסבר'],
    ['auth.sendResetBtn', 'איפוס סיסמה: כפתור'],
    ['auth.resetEmailSent', 'איפוס סיסמה: אחרי שליחה'],
    ['auth.backToSignInLink', 'איפוס סיסמה: חזרה'],
    ['auth.recoveryTitle', 'סיסמה חדשה: כותרת'],
    ['auth.recoverySubtitle', 'סיסמה חדשה: הסבר'],
    ['auth.updatePasswordBtn', 'סיסמה חדשה: כפתור'],
    ['auth.passwordUpdated', 'סיסמה חדשה: אחרי שמירה'],
    ['auth.errors.missingConsent', 'שגיאה: לא אושרו המסמכים'],
    ['auth.errors.missingDisplayName', 'שגיאה: חסר שם'],
    ['auth.errors.invalidEmail', 'שגיאה: מייל לא תקין'],
    ['auth.errors.weakPassword', 'שגיאה: סיסמה קצרה'],
    ['auth.errors.invalidCredentials', 'שגיאה: פרטים לא נכונים'],
    ['auth.errors.alreadyRegistered', 'שגיאה: המייל כבר רשום'],
    ['auth.errors.emailNotConfirmed', 'שגיאה: המייל לא אושר'],
    ['auth.errors.rateLimit', 'שגיאה: יותר מדי ניסיונות'],
    ['auth.errors.samePassword', 'שגיאה: אותה סיסמה'],
    ['auth.errors.generic', 'שגיאה כללית'],
  ]),
  ...legalSections,
  section('מסמכים: יצירת קשר', [
    ['legal.contactTitle', 'בסוף כל מסמך: כותרת'],
    ['legal.contactForm', 'בסוף כל מסמך: פנייה מהאפליקציה'],
    ['legal.contactByEmail', 'בסוף כל מסמך: לפני כתובת המייל'],
    ['legal.contactEmail', 'בסוף כל מסמך: כתובת המייל'],
  ]),
];

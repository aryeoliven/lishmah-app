import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  ChevronLeft,
  CloudOff,
  Lock,
  Mail,
  User,
  Users,
} from 'lucide-react';
import { HE, mapAuthErrorToHebrew } from '../i18n/he';
import { supabase } from '../lib/supabase';
import { getAppOrigin } from '../utils/appUrl';
import { getVisitOrigin } from '../utils/visitOrigin';
import { playClick, playLocked, playStamp } from '../utils/sound';
import { BrandLogo } from './BrandLogo';
import { LegalDocModal, type LegalDocKey } from './LegalDocModal';

export type AuthCardMode = 'signin' | 'signup' | 'forgot' | 'recovery';

interface AuthScreenProps {
  isConfigured: boolean;
  forceRecoveryMode?: boolean;
  hasPendingInvite?: boolean;
  onContinueLocal?: () => void;
  onRecoveryComplete?: () => void;
}

export function AuthScreen({
  isConfigured,
  forceRecoveryMode = false,
  hasPendingInvite = false,
  onContinueLocal,
  onRecoveryComplete,
}: AuthScreenProps) {
  const [cardMode, setCardMode] = useState<AuthCardMode>(
    forceRecoveryMode ? 'recovery' : 'signin'
  );
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [doc, setDoc] = useState<LegalDocKey | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (forceRecoveryMode) {
      setCardMode('recovery');
      setErrorMsg(null);
      setSuccessMsg(null);
      setPassword('');
    }
  }, [forceRecoveryMode]);

  const switchMode = (next: AuthCardMode) => {
    playClick();
    setCardMode(next);
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const isValidEmail = (val: string): boolean =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim());

  const handleGoogleSignIn = async () => {
    if (submitting || googleSubmitting) return;
    if (!supabase) {
      playLocked();
      setErrorMsg(HE.setupNotice.title);
      return;
    }

    setErrorMsg(null);
    setSuccessMsg(null);
    playClick();
    setGoogleSubmitting(true);

    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin,
        },
      });
      if (error) {
        playLocked();
        setErrorMsg(mapAuthErrorToHebrew(error.message));
        setGoogleSubmitting(false);
      }
    } catch {
      playLocked();
      setErrorMsg(HE.auth.errors.generic);
      setGoogleSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting || googleSubmitting) return;
    if (!supabase) {
      playLocked();
      setErrorMsg(HE.setupNotice.title);
      return;
    }

    setErrorMsg(null);
    setSuccessMsg(null);

    const trimmedEmail = email.trim();
    const trimmedName = displayName.trim();

    if (cardMode === 'signup' && !trimmedName) {
      playLocked();
      setErrorMsg(HE.auth.errors.missingDisplayName);
      return;
    }

    if (cardMode === 'signup' && !accepted) {
      playLocked();
      setErrorMsg(HE.auth.errors.missingConsent);
      return;
    }

    if (cardMode !== 'recovery' && !isValidEmail(trimmedEmail)) {
      playLocked();
      setErrorMsg(HE.auth.errors.invalidEmail);
      return;
    }

    if (cardMode !== 'forgot' && password.length < 6) {
      playLocked();
      setErrorMsg(HE.auth.errors.weakPassword);
      return;
    }

    playClick();
    setSubmitting(true);

    try {
      if (cardMode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });
        if (error) {
          playLocked();
          setErrorMsg(mapAuthErrorToHebrew(error.message));
          return;
        }
        playStamp();
      } else if (cardMode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
          options: {
            data: {
              display_name: trimmedName,
              // The confirmation email may open in another browser
              origin: getVisitOrigin(),
              accepted_terms: HE.legal.updatedDate,
            },
          },
        });
        if (error) {
          playLocked();
          setErrorMsg(mapAuthErrorToHebrew(error.message));
          return;
        }
        playStamp();
        if (data.user && !data.session) {
          setSuccessMsg(HE.auth.confirmEmailSent);
        }
      } else if (cardMode === 'forgot') {
        const { error } = await supabase.auth.resetPasswordForEmail(
          trimmedEmail,
          {
            redirectTo: getAppOrigin(),
          }
        );
        if (error) {
          playLocked();
          setErrorMsg(mapAuthErrorToHebrew(error.message));
          return;
        }
        playStamp();
        setSuccessMsg(HE.auth.resetEmailSent);
      } else if (cardMode === 'recovery') {
        const { error } = await supabase.auth.updateUser({
          password,
        });
        if (error) {
          playLocked();
          setErrorMsg(mapAuthErrorToHebrew(error.message));
          return;
        }
        playStamp();
        setSuccessMsg(HE.auth.passwordUpdated);
        window.setTimeout(() => {
          onRecoveryComplete?.();
        }, 450);
      }
    } catch {
      playLocked();
      setErrorMsg(HE.auth.errors.generic);
    } finally {
      setSubmitting(false);
    }
  };

  const docLink = (key: LegalDocKey) => (
    <button
      type="button"
      onClick={() => {
        playClick();
        setDoc(key);
      }}
      className="font-medium underline underline-offset-4"
    >
      {HE.legal.docs[key].title}
    </button>
  );

  return (
    <div className="relative flex-1 flex flex-col justify-center px-5 py-8 min-h-[100dvh] kviyus-victory-canvas overflow-clip">
      {/* Soft Drifting Ambient Glory Clouds */}
      <img
        src="/illustrations/glory-cloud-1.png"
        alt=""
        aria-hidden="true"
        loading="eager"
        decoding="async"
        className="pointer-events-none select-none absolute top-10 -start-10 w-44 opacity-75 animate-cloud-drift"
      />
      <img
        src="/illustrations/glory-cloud-2.png"
        alt=""
        aria-hidden="true"
        loading="eager"
        decoding="async"
        className="pointer-events-none select-none absolute top-24 -end-12 w-48 opacity-70 animate-cloud-drift-reverse"
      />
      <img
        src="/illustrations/glory-cloud-3.png"
        alt=""
        aria-hidden="true"
        loading="eager"
        decoding="async"
        className="pointer-events-none select-none absolute -bottom-2 -start-6 w-52 opacity-75 animate-cloud-drift-reverse"
      />

      {/* Brand Header + Companion Cloud */}
      <div className="relative z-10 flex flex-col items-center text-center mb-6">
        <img
          src={
            hasPendingInvite
              ? '/illustrations/cloud-success.png'
              : '/illustrations/cloud.png'
          }
          alt=""
          aria-hidden="true"
          loading="eager"
          decoding="async"
          className="w-[144px] h-auto object-contain select-none pointer-events-none mb-1 animate-parasha-chest-float"
        />
        <BrandLogo large />
        <p className="mt-1.5 text-sm font-normal text-kviyus-muted">
          {HE.tagline}
        </p>

        {hasPendingInvite && (
          <div className="mt-3 px-4 py-1.5 rounded-full bg-kviyus-today/55 border border-kviyus-today text-kviyus-fg text-xs font-medium inline-flex items-center gap-1.5 shadow-sm animate-stamp-pop">
            <Users className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
            <span>{HE.auth.invitedPill}</span>
          </div>
        )}
      </div>

      {/* Quiet Non-Crashing Setup Notice when Supabase Env Vars are Missing */}
      {!isConfigured ? (
        <div className="relative z-10 kviyus-modal-card p-6 flex flex-col items-center text-center animate-card-spring-enter">
          <div className="w-12 h-12 rounded-full bg-kviyus-sky/60 flex items-center justify-center mb-3.5">
            <CloudOff
              className="w-6 h-6 text-kviyus-fg"
              strokeWidth={1.75}
            />
          </div>

          <span className="px-3 py-0.5 rounded-full bg-kviyus-today/55 text-kviyus-fg text-xs font-medium mb-2">
            {HE.setupNotice.badge}
          </span>

          <h2 className="text-lg font-medium text-kviyus-fg">
            {HE.setupNotice.title}
          </h2>

          <p className="mt-2 w-full text-start text-sm font-normal leading-relaxed text-kviyus-muted">
            {HE.setupNotice.body}
          </p>

          {onContinueLocal && (
            <button
              type="button"
              onClick={() => {
                playClick();
                onContinueLocal();
              }}
              className="glow-button mt-5 w-full"
            >
              <span>{HE.setupNotice.continueLocalBtn}</span>
              <ChevronLeft className="w-4 h-4" strokeWidth={1.75} />
            </button>
          )}
        </div>
      ) : (
        /* Single Focused Airy Studio Authentication Card */
        <div className="relative z-10 kviyus-modal-card p-6 animate-card-spring-enter">
          {/* Segmented Sign In / Sign Up Switcher */}
          {(cardMode === 'signin' || cardMode === 'signup') && (
            <>
              <div className="grid grid-cols-2 gap-1.5 bg-[#EBEDF8] p-1.5 rounded-2xl mb-5">
                <button
                  type="button"
                  onClick={() => switchMode('signin')}
                  className={`py-2.5 rounded-xl text-xs font-medium transition-all ${
                    cardMode === 'signin'
                      ? 'bg-kviyus-surface text-kviyus-fg shadow-sm'
                      : 'text-kviyus-muted hover:text-kviyus-fg'
                  }`}
                >
                  {HE.auth.signInTab}
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('signup')}
                  className={`py-2.5 rounded-xl text-xs font-medium transition-all ${
                    cardMode === 'signup'
                      ? 'bg-kviyus-surface text-kviyus-fg shadow-sm'
                      : 'text-kviyus-muted hover:text-kviyus-fg'
                  }`}
                >
                  {HE.auth.signUpTab}
                </button>
              </div>

              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={submitting || googleSubmitting}
                className="w-full h-[54px] px-7 rounded-2xl bg-kviyus-card border border-kviyus-sky text-kviyus-fg text-[17px] leading-[1.2] font-medium shadow-[0_10px_30px_rgba(58,60,102,0.10)] inline-flex items-center justify-center gap-3 transition-transform active:scale-[0.985] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-kviyus-fg focus-visible:outline-offset-[3px] disabled:bg-kviyus-sky disabled:text-kviyus-muted disabled:shadow-none disabled:cursor-default"
              >
                <img
                  src="/icons/google-logo.svg"
                  alt=""
                  aria-hidden="true"
                  className="w-5 h-5 shrink-0 select-none pointer-events-none"
                />
                <span>
                  {googleSubmitting
                    ? HE.auth.loadingBtn
                    : HE.auth.continueWithGoogleBtn}
                </span>
              </button>

              <div
                className="flex items-center gap-3 my-4"
                role="separator"
                aria-label={HE.auth.orDivider}
              >
                <span className="h-px flex-1 bg-kviyus-sky" aria-hidden="true" />
                <span className="text-sm font-normal text-kviyus-muted">
                  {HE.auth.orDivider}
                </span>
                <span className="h-px flex-1 bg-kviyus-sky" aria-hidden="true" />
              </div>
            </>
          )}

          {/* Forgot Password Header */}
          {cardMode === 'forgot' && (
            <div className="mb-4 text-start">
              <button
                type="button"
                onClick={() => switchMode('signin')}
                className="inline-flex items-center gap-1 text-xs font-medium text-kviyus-success hover:underline mb-2.5"
              >
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span>{HE.auth.backToSignInLink}</span>
              </button>
              <h2 className="text-lg font-medium text-kviyus-fg">
                {HE.auth.forgotTitle}
              </h2>
              <p className="text-xs font-normal text-kviyus-muted mt-0.5">
                {HE.auth.forgotSubtitle}
              </p>
            </div>
          )}

          {/* Password Recovery Header */}
          {cardMode === 'recovery' && (
            <div className="mb-4 text-start">
              <h2 className="text-lg font-medium text-kviyus-fg">
                {HE.auth.recoveryTitle}
              </h2>
              <p className="text-xs font-normal text-kviyus-muted mt-0.5">
                {HE.auth.recoverySubtitle}
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
            {/* Display Name (Sign Up Only) */}
            {cardMode === 'signup' && (
              <div className="flex flex-col gap-1.5 text-start">
                <label
                  htmlFor="auth-display-name"
                  className="text-xs font-medium text-kviyus-fg"
                >
                  {HE.auth.displayNameLabel}
                </label>
                <div className="relative flex items-center">
                  <User
                    className="w-4 h-4 text-kviyus-muted absolute start-3.5 pointer-events-none"
                    strokeWidth={1.75}
                  />
                  <input
                    id="auth-display-name"
                    type="text"
                    autoComplete="name"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder={HE.auth.displayNamePlaceholder}
                    className="w-full ps-10 pe-4 py-2.5 rounded-2xl bg-[#F4F5FA] border border-kviyus-sky text-sm font-normal text-kviyus-fg placeholder:text-kviyus-muted/70 focus:outline-none focus:border-kviyus-success focus:bg-white transition-colors"
                  />
                </div>
              </div>
            )}

            {/* Email (Sign In, Sign Up, Forgot) */}
            {cardMode !== 'recovery' && (
              <div className="flex flex-col gap-1.5 text-start">
                <label
                  htmlFor="auth-email"
                  className="text-xs font-medium text-kviyus-fg"
                >
                  {HE.auth.emailLabel}
                </label>
                <div className="relative flex items-center">
                  <Mail
                    className="w-4 h-4 text-kviyus-muted absolute start-3.5 pointer-events-none"
                    strokeWidth={1.75}
                  />
                  <input
                    id="auth-email"
                    type="email"
                    dir="ltr"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={HE.auth.emailPlaceholder}
                    className="w-full px-10 py-2.5 rounded-2xl bg-[#F4F5FA] border border-kviyus-sky text-sm font-normal text-kviyus-fg text-start placeholder:text-kviyus-muted/70 focus:outline-none focus:border-kviyus-success focus:bg-white transition-colors"
                  />
                </div>
              </div>
            )}

            {/* Password (Sign In, Sign Up, Recovery) */}
            {cardMode !== 'forgot' && (
              <div className="flex flex-col gap-1.5 text-start">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="auth-password"
                    className="text-xs font-medium text-kviyus-fg"
                  >
                    {cardMode === 'recovery'
                      ? HE.auth.newPasswordLabel
                      : HE.auth.passwordLabel}
                  </label>

                  {cardMode === 'signin' && (
                    <button
                      type="button"
                      onClick={() => switchMode('forgot')}
                      className="text-xs font-medium text-kviyus-success hover:underline"
                    >
                      {HE.auth.forgotPasswordLink}
                    </button>
                  )}
                </div>

                <div className="relative flex items-center">
                  <Lock
                    className="w-4 h-4 text-kviyus-muted absolute start-3.5 pointer-events-none"
                    strokeWidth={1.75}
                  />
                  <input
                    id="auth-password"
                    type="password"
                    dir="ltr"
                    autoComplete={
                      cardMode === 'signin' ? 'current-password' : 'new-password'
                    }
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={HE.auth.passwordPlaceholder}
                    className="w-full px-10 py-2.5 rounded-2xl bg-[#F4F5FA] border border-kviyus-sky text-sm font-normal text-kviyus-fg text-start placeholder:text-kviyus-muted/70 focus:outline-none focus:border-kviyus-success focus:bg-white transition-colors"
                  />
                </div>
              </div>
            )}

            {/* Consent (Sign Up Only) */}
            {cardMode === 'signup' && (
              <div className="flex items-start gap-1 text-start">
                <label className="-ms-3 -my-3 w-11 h-11 shrink-0 flex items-center justify-center cursor-pointer">
                  <input
                    id="auth-consent"
                    type="checkbox"
                    checked={accepted}
                    onChange={(e) => {
                      setAccepted(e.target.checked);
                      setErrorMsg(null);
                    }}
                    aria-labelledby="auth-consent-text"
                    className="w-[18px] h-[18px] accent-kviyus-fg"
                  />
                </label>
                <p
                  id="auth-consent-text"
                  className="text-xs font-normal leading-normal text-kviyus-fg"
                >
                  <label htmlFor="auth-consent">
                    {HE.legal.consentBefore}
                  </label>{' '}
                  {docLink('terms')} {HE.legal.consentAnd}{' '}
                  {docLink('privacy')}
                </p>
              </div>
            )}

            {/* Error Notice */}
            {errorMsg && (
              <div className="rounded-2xl bg-kviyus-coral/20 border border-kviyus-coral/50 px-3.5 py-2.5 flex items-start gap-2 text-start">
                <AlertCircle
                  className="w-4 h-4 text-kviyus-fg shrink-0 mt-0.5"
                  strokeWidth={1.75}
                />
                <p className="text-xs font-medium text-kviyus-fg leading-snug">
                  {errorMsg}
                </p>
              </div>
            )}

            {/* Success Notice */}
            {successMsg && (
              <div className="rounded-2xl bg-kviyus-success/15 border border-kviyus-success/40 px-3.5 py-2.5 flex items-start gap-2 text-start">
                <Check
                  className="w-4 h-4 text-kviyus-success shrink-0 mt-0.5"
                  strokeWidth={2}
                />
                <p className="text-xs font-medium text-kviyus-fg leading-snug">
                  {successMsg}
                </p>
              </div>
            )}

            {/* Primary .glow-button CTA */}
            <button
              type="submit"
              disabled={submitting || googleSubmitting}
              className="glow-button mt-2 w-full"
            >
              <span>
                {submitting
                  ? HE.auth.loadingBtn
                  : cardMode === 'signin'
                  ? HE.auth.signInBtn
                  : cardMode === 'signup'
                  ? HE.auth.signUpBtn
                  : cardMode === 'forgot'
                  ? HE.auth.sendResetBtn
                  : HE.auth.updatePasswordBtn}
              </span>
              {!submitting && (
                <ChevronLeft className="w-4 h-4" strokeWidth={1.75} />
              )}
            </button>
          </form>
        </div>
      )}

      {doc && <LegalDocModal doc={doc} onClose={() => setDoc(null)} />}
    </div>
  );
}

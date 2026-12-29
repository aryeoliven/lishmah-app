import { useEffect, useState, type ReactNode } from 'react';
import { HE, mapAuthErrorToHebrew } from '../i18n/he';
import { supabase } from '../lib/supabase';
import { getAppOrigin } from '../utils/appUrl';
import { getVisitOrigin } from '../utils/visitOrigin';
import { playClick, playLocked, playStamp } from '../utils/sound';
import { BrandLogo } from './BrandLogo';
import { LegalDocModal, type LegalDocKey } from './LegalDocModal';
import { Button, Character, Field, FormError, Icon, IconButton, Kicker, LinkButton, Tabs } from './ui';

type AuthMode = 'welcome' | 'signin' | 'signup' | 'forgot' | 'recovery';
type ErrorPlace = 'name' | 'email' | 'password' | 'consent' | 'form';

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
  const [mode, setMode] = useState<AuthMode>(
    forceRecoveryMode ? 'recovery' : 'welcome'
  );
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [doc, setDoc] = useState<LegalDocKey | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [error, setError] = useState<{ place: ErrorPlace; text: string } | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (forceRecoveryMode) {
      setMode('recovery');
      setError(null);
      setSuccessMsg(null);
      setPassword('');
    }
  }, [forceRecoveryMode]);

  const switchMode = (next: AuthMode) => {
    playClick();
    setMode(next);
    setError(null);
    setSuccessMsg(null);
  };

  const fail = (place: ErrorPlace, text: string) => {
    playLocked();
    setError({ place, text });
  };

  /** Errors of the server, next to the field they speak about */
  const failFromServer = (message: string) => {
    const text = mapAuthErrorToHebrew(message);
    const errors = HE.auth.errors;
    fail(
      text === errors.invalidCredentials || text === errors.weakPassword || text === errors.samePassword
        ? 'password'
        : text === errors.alreadyRegistered || text === errors.emailNotConfirmed || text === errors.invalidEmail
        ? 'email'
        : 'form',
      text
    );
  };

  const isValidEmail = (val: string): boolean =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim());

  const handleGoogleSignIn = async () => {
    if (submitting || googleSubmitting) return;
    if (!supabase) {
      fail('form', HE.setupNotice.title);
      return;
    }

    setError(null);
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
        failFromServer(error.message);
        setGoogleSubmitting(false);
      }
    } catch {
      fail('form', HE.auth.errors.generic);
      setGoogleSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting || googleSubmitting) return;
    if (!supabase) {
      fail('form', HE.setupNotice.title);
      return;
    }

    setError(null);
    setSuccessMsg(null);

    const trimmedEmail = email.trim();
    const trimmedName = displayName.trim();

    if (mode === 'signup' && !trimmedName) {
      fail('name', HE.auth.errors.missingDisplayName);
      return;
    }

    if (mode === 'signup' && !accepted) {
      fail('consent', HE.auth.errors.missingConsent);
      return;
    }

    if (mode !== 'recovery' && !isValidEmail(trimmedEmail)) {
      fail('email', HE.auth.errors.invalidEmail);
      return;
    }

    if (mode !== 'forgot' && password.length < 6) {
      fail('password', HE.auth.errors.weakPassword);
      return;
    }

    playClick();
    setSubmitting(true);

    try {
      if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });
        if (error) {
          failFromServer(error.message);
          return;
        }
        playStamp();
      } else if (mode === 'signup') {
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
          failFromServer(error.message);
          return;
        }
        playStamp();
        if (data.user && !data.session) {
          setSuccessMsg(HE.auth.confirmEmailSent);
        }
      } else if (mode === 'forgot') {
        const { error } = await supabase.auth.resetPasswordForEmail(
          trimmedEmail,
          {
            redirectTo: getAppOrigin(),
          }
        );
        if (error) {
          failFromServer(error.message);
          return;
        }
        playStamp();
        setSuccessMsg(HE.auth.resetEmailSent);
      } else if (mode === 'recovery') {
        const { error } = await supabase.auth.updateUser({
          password,
        });
        if (error) {
          failFromServer(error.message);
          return;
        }
        playStamp();
        setSuccessMsg(HE.auth.passwordUpdated);
        window.setTimeout(() => {
          onRecoveryComplete?.();
        }, 450);
      }
    } catch {
      fail('form', HE.auth.errors.generic);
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
      className="text-blue"
    >
      {HE.legal.docs[key].title}
    </button>
  );
  const errorAt = (place: ErrorPlace) => (error?.place === place ? error.text : null);
  const busy = submitting || googleSubmitting;
  const openDoc = doc && <LegalDocModal doc={doc} onClose={() => setDoc(null)} />;

  const googleButton = (label: string) => (
    <Button variant="white" icon="google" disabled={busy} onClick={() => void handleGoogleSignIn()}>
      {googleSubmitting ? HE.auth.loadingBtn : label}
    </Button>
  );

  // Without the settings of the server there is nothing to sign in to
  if (!isConfigured) {
    return (
      <div className="paper flex min-h-[100dvh] flex-1 flex-col items-center justify-center px-7 py-9 text-center">
        <BrandLogo large />
        <h2 className="mt-8 text-24">{HE.setupNotice.title}</h2>
        <p className="mb-6 mt-3 text-18">{HE.setupNotice.body}</p>
        {onContinueLocal && (
          <Button
            onClick={() => {
              playClick();
              onContinueLocal();
            }}
          >
            {HE.setupNotice.continueLocalBtn}
          </Button>
        )}
      </div>
    );
  }

  if (mode === 'welcome') {
    return (
      <div className="paper-horizon pb-safe flex min-h-[100dvh] flex-1 flex-col px-7 pt-9 text-center">
        <div className="flex justify-center">
          <BrandLogo large />
        </div>
        <div className="flex flex-1 items-center justify-center py-4">
          <Character name={hasPendingInvite ? 'pair' : 'hiker'} width={250} />
        </div>
        <div>
          <Kicker as="p">{HE.auth.welcomeKicker}</Kicker>
        </div>
        <h2 className="mt-3 text-balance text-30">{HE.auth.welcomeTitle}</h2>
        {hasPendingInvite ? (
          <p className="mt-3.5 text-20">{HE.auth.invitedPill}</p>
        ) : (
          <>
            <p className="mt-3.5 text-20">{HE.auth.welcomeBody}</p>
            <blockquote className="text-20">{HE.auth.welcomeQuote}</blockquote>
            <p className="mt-2 text-14 text-ink-soft">{HE.auth.welcomeQuoteSource}</p>
          </>
        )}
        <div className="mt-7 flex flex-col gap-3.5">
          <Button icon="mail" onClick={() => switchMode('signin')}>
            {HE.auth.welcomeEmailBtn}
          </Button>
          {googleButton(HE.auth.welcomeGoogleBtn)}
          {error && <FormError>{error.text}</FormError>}
        </div>
        <LinkButton className="mt-1 self-center" onClick={() => switchMode('signup')}>
          {HE.auth.welcomeSignUpLink}
        </LinkButton>
      </div>
    );
  }

  // The mail with the link is on its way
  if (mode === 'forgot' && successMsg) {
    return (
      <AuthPage onBack={() => switchMode('signin')}>
        <div className="text-center" role="status">
          <Character name="thumbs-up" width={210} className="mx-auto mb-3.5 mt-2" />
          <h2 className="text-30">{HE.auth.forgotTitle}</h2>
          <p className="mt-3.5 text-20">{successMsg}</p>
          <p dir="ltr" className="mt-3.5 break-all text-18 text-ink-soft">
            {email.trim()}
          </p>
        </div>
        <Button className="mt-8" onClick={() => switchMode('signin')}>
          {HE.auth.backToSignInLink}
        </Button>
      </AuthPage>
    );
  }

  const isEntry = mode === 'signin' || mode === 'signup';

  return (
    <AuthPage
      onBack={
        mode === 'recovery'
          ? undefined
          : () => switchMode(mode === 'forgot' ? 'signin' : 'welcome')
      }
    >
      {isEntry ? (
        <>
          <div className="mb-6">
            <Tabs
              label={HE.auth.signInTab}
              value={mode}
              options={[
                { value: 'signup', label: HE.auth.signUpTab },
                { value: 'signin', label: HE.auth.signInTab },
              ]}
              onChange={switchMode}
            />
          </div>
          {googleButton(HE.auth.continueWithGoogleBtn)}
          <div
            role="separator"
            aria-label={HE.auth.orDivider}
            className="my-5 flex items-center gap-3 text-16 leading-none text-ink-soft"
          >
            <span className="h-px flex-1 bg-track" />
            {HE.auth.orDivider}
            <span className="h-px flex-1 bg-track" />
          </div>
        </>
      ) : (
        <div className="mb-6 text-center">
          <h2 className="text-30">
            {mode === 'forgot' ? HE.auth.forgotTitle : HE.auth.recoveryTitle}
          </h2>
          <p className="mt-3 text-20">
            {mode === 'forgot' ? HE.auth.forgotSubtitle : HE.auth.recoverySubtitle}
          </p>
        </div>
      )}

      <form
        noValidate
        onSubmit={(event) => void handleSubmit(event)}
        className="flex flex-col gap-[18px]"
      >
        {mode === 'signup' && (
          <Field
            label={HE.auth.displayNameLabel}
            autoComplete="name"
            value={displayName}
            error={errorAt('name')}
            onChange={(event) => setDisplayName(event.target.value)}
            placeholder={HE.auth.displayNamePlaceholder}
          />
        )}
        {mode !== 'recovery' && (
          <Field
            label={HE.auth.emailLabel}
            type="email"
            dir="ltr"
            autoComplete="email"
            value={email}
            error={errorAt('email')}
            onChange={(event) => setEmail(event.target.value)}
            placeholder={HE.auth.emailPlaceholder}
          />
        )}
        {mode !== 'forgot' && (
          <Field
            label={mode === 'recovery' ? HE.auth.newPasswordLabel : HE.auth.passwordLabel}
            type="password"
            dir="ltr"
            className="placeholder:text-right"
            autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
            value={password}
            error={errorAt('password')}
            onChange={(event) => setPassword(event.target.value)}
            placeholder={HE.auth.passwordPlaceholder}
            side={
              mode === 'signin' && (
                <LinkButton className="-my-3" onClick={() => switchMode('forgot')}>
                  {HE.auth.forgotPasswordLink}
                </LinkButton>
              )
            }
          />
        )}

        {mode === 'signup' && (
          <div>
            <div className="flex items-start gap-2.5">
              <span className="relative -m-2.5 h-11 w-11 shrink-0 p-2.5">
                <input
                  id="auth-consent"
                  type="checkbox"
                  checked={accepted}
                  onChange={(event) => {
                    setAccepted(event.target.checked);
                    setError(null);
                  }}
                  aria-labelledby="auth-consent-text"
                  aria-invalid={error?.place === 'consent'}
                  className="peer absolute inset-0 h-full w-full cursor-pointer opacity-0"
                />
                <span
                  aria-hidden="true"
                  className={`pointer-events-none flex h-6 w-6 items-center justify-center rounded-control border-2 peer-focus-visible:border-blue ${
                    accepted
                      ? 'border-ink bg-ink text-white'
                      : error?.place === 'consent'
                      ? 'border-red bg-white'
                      : 'border-transparent bg-white'
                  }`}
                >
                  {accepted && <Icon name="check" size={20} />}
                </span>
              </span>
              <p id="auth-consent-text" className="text-16">
                <label htmlFor="auth-consent">{HE.legal.consentBefore}</label> {docLink('terms')}{' '}
                {HE.legal.consentAnd} {docLink('privacy')}
              </p>
            </div>
            {errorAt('consent') && <FormError>{errorAt('consent')}</FormError>}
          </div>
        )}

        {errorAt('form') && <FormError>{errorAt('form')}</FormError>}
        {successMsg && (
          <p role="status" className="flex items-start gap-1.5 text-18">
            <Icon name="check" className="mt-px" />
            {successMsg}
          </p>
        )}

        <Button type="submit" disabled={busy} className="mt-2">
          {submitting
            ? HE.auth.loadingBtn
            : mode === 'signin'
            ? HE.auth.signInBtn
            : mode === 'signup'
            ? HE.auth.signUpBtn
            : mode === 'forgot'
            ? HE.auth.sendResetBtn
            : HE.auth.updatePasswordBtn}
        </Button>
      </form>
      {openDoc}
    </AuthPage>
  );
}

/** Small logo, a way back, and one form */
function AuthPage({ onBack, children }: { onBack?: () => void; children: ReactNode }) {
  return (
    <div className="paper pt-safe-3 pb-safe min-h-[100dvh] flex-1 px-7">
      <header className="relative mb-6 flex h-11 items-center justify-center">
        {onBack && (
          <IconButton
            name="chevron-right"
            size={26}
            label={HE.legal.backBtn}
            onClick={onBack}
            className="absolute -right-3.5 top-0"
          />
        )}
        <BrandLogo />
      </header>
      {children}
    </div>
  );
}

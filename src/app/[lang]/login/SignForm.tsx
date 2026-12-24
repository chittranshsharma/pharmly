'use client'

import { useActionState, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, ShieldCheck, Eye, EyeOff } from 'lucide-react'
import type { Lang } from '@/lib/model'
import type { SignState } from '@/lib/auth'
import styles from './sign.module.css'

type Props = {
  lang: Lang
  mode: 'login' | 'register' | 'recover'
  local: boolean
  submit: (prev: SignState, data: FormData) => Promise<SignState>
}
export default function SignForm({ lang, mode, local, submit }: Props) {
  const [state, act, busy] = useActionState(submit, {})
  const [show, reveal] = useState(false)
  const [mobile, setMobile] = useState('')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const t = (en: string, hi: string) => (lang === 'hi' ? hi : en)
  const register = mode === 'register',
    login = mode === 'login',
    step = !!state.step
  const setPassword = (register && !step) || (mode === 'recover' && step)
  const base = '/' + lang + '/'
  const title = step
    ? t('Check WhatsApp', 'WhatsApp देखें')
    : register
      ? t('Create your account', 'खाता बनाएँ')
      : login
        ? t('Welcome back', 'फिर से स्वागत है')
        : t('Reset your password', 'पासवर्ड बदलें')
  const subtitle = step
    ? t('Enter the 6-digit code for +91 ', '6 अंकों का कोड दर्ज करें। मोबाइल +91 ') +
      (state.mobile || '') +
      t('. Valid for 5 minutes.', '। 5 मिनट तक मान्य।')
    : register
      ? t(
          'Try Standard free for 7 days. No card needed.',
          '7 दिन Standard मुफ़्त आज़माएँ। कार्ड की ज़रूरत नहीं है।',
        )
      : login
        ? t('Sign in to manage your pharmacy.', 'अपनी फ़ार्मेसी सँभालने के लिए साइन इन करें।')
        : t(
            'Verify your mobile on WhatsApp to set a new password.',
            'नया पासवर्ड बनाने के लिए WhatsApp पर मोबाइल की पुष्टि करें।',
          )
  const passwordInput = (confirm = false) => (
    <label className="field">
      {confirm
        ? t('Confirm password', 'पासवर्ड फिर से लिखें')
        : login
          ? t('Password', 'पासवर्ड')
          : t('New password', 'नया पासवर्ड')}
      <span className={styles.password}>
        <input
          name={confirm ? 'confirm' : 'password'}
          type={show ? 'text' : 'password'}
          autoComplete={login ? 'current-password' : 'new-password'}
          required
          minLength={login ? 1 : 8}
          maxLength={72}
          placeholder={login || confirm ? '' : t('At least 8 characters', 'कम से कम 8 अक्षर')}
        />
        {!confirm && (
          <button
            type="button"
            aria-label={show ? t('Hide passwords', 'पासवर्ड छिपाएँ') : t('Show passwords', 'पासवर्ड दिखाएँ')}
            aria-pressed={show}
            onClick={() => reveal(!show)}
          >
            {show ? <EyeOff size={19} /> : <Eye size={19} />}
          </button>
        )}
      </span>
    </label>
  )
  return (
    <section className={styles.card}>
      <div className={styles.heading}>
        <h1>{title}</h1>
        <p className="muted">{subtitle}</p>
      </div>
      {local && !step && (
        <p className={styles.test}>
          {t(
            'Local test • Use fictional details. No WhatsApp messages will be sent.',
            'स्थानीय परीक्षण • काल्पनिक जानकारी भरें। WhatsApp संदेश नहीं भेजे जाएँगे।',
          )}
        </p>
      )}
      <form action={act}>
        {register && !step && (
          <label className="field">
            {t('Full name', 'पूरा नाम')}
            <input
              name="name"
              required
              maxLength={100}
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
        )}
        {!step ? (
          <label className="field">
            {t('WhatsApp mobile number', 'WhatsApp मोबाइल नंबर')}
            <span className={styles.phone}>
              <span>+91</span>
              <input
                type="tel"
                name="mobile"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                required
                autoComplete={login ? 'username' : 'tel-national'}
                inputMode="tel"
                placeholder={t('10-digit number', '10 अंकों का नंबर')}
                maxLength={18}
              />
            </span>
          </label>
        ) : (
          <>
            <input name="mobile" type="hidden" value={state.mobile || ''} />
            {local && state.localCode && (
              <p className={styles.test}>
                {t('Local test inbox • No message sent', 'स्थानीय टेस्ट इनबॉक्स • संदेश नहीं भेजा गया')}{' '}
                <strong>{state.localCode}</strong>
              </p>
            )}
            <label className="field">
              {t('WhatsApp code', 'WhatsApp कोड')}
              <input
                className={styles.otp}
                type="text"
                inputMode="numeric"
                name="code"
                required
                pattern="[0-9]{6}"
                maxLength={6}
                autoComplete="one-time-code"
              />
            </label>
          </>
        )}
        {register && !step && (
          <label className="field">
            {t('Email (optional)', 'ईमेल (वैकल्पिक)')}
            <input
              type="email"
              name="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              maxLength={254}
              autoComplete="email"
            />
          </label>
        )}
        {login && passwordInput()}
        {setPassword && (
          <div className={styles.pair}>
            {passwordInput()}
            {passwordInput(true)}
          </div>
        )}
        {register && !step && (
          <label className={styles.check}>
            <input name="consent" type="checkbox" required />
            <span>
              {t('I agree to the ', 'मैं ')}
              <Link href={base + 'terms'} target="_blank">
                {t('terms', 'शर्तों')}
              </Link>
              {t(' and ', ' और ')}
              <Link href={base + 'privacy'} target="_blank">
                {t('privacy policy', 'गोपनीयता नीति')}
              </Link>
              {t(
                ' and consent to verification on WhatsApp.',
                ' से सहमत हूँ और WhatsApp से पुष्टि की अनुमति देता हूँ।',
              )}
            </span>
          </label>
        )}
        {login && (
          <div className={styles.links}>
            <label className={styles.check}>
              <input name="remember" type="checkbox" />
              {t('Remember me', 'मुझे याद रखें')}
            </label>
            <Link href={base + 'recover'}>{t('Forgot password?', 'पासवर्ड भूल गए?')}</Link>
          </div>
        )}
        {state.error && (
          <div role="alert" className="error">
            {state.error}
          </div>
        )}
        <button className="btn" disabled={busy} name="stage" value={step ? 'check' : 'start'}>
          {busy
            ? t('Please wait…', 'कृपया रुकें…')
            : step
              ? register
                ? t('Verify and continue', 'पुष्टि करें और आगे बढ़ें')
                : t('Reset and sign in', 'पासवर्ड बदलें और साइन इन करें')
              : login
                ? t('Sign in', 'साइन इन करें')
                : t('Send WhatsApp code', 'WhatsApp कोड भेजें')}
          {step ? <ShieldCheck size={19} /> : <ArrowRight size={19} />}
        </button>
        {step && (
          <button className="btn secondary" name="stage" value="back" formNoValidate disabled={busy}>
            {t('Change number or request a new code', 'नंबर बदलें या नया कोड मँगाएँ')}
          </button>
        )}
      </form>
      <footer>
        {login
          ? t('New to Pharmly? ', 'Pharmly पर नए हैं? ')
          : register
            ? t('Already have an account? ', 'खाता है? ')
            : ''}
        <Link href={base + (login ? 'register' : 'login')}>
          {login ? t('Create an account', 'खाता बनाएँ') : t('Sign in', 'साइन इन करें')}
        </Link>
      </footer>
    </section>
  )
}

import Enquiry from '@/components/Enquiry'
import { Brand, Language } from '@/components/Brand'
import { authenticate, type SignState } from '@/lib/auth'
import { local } from '@/lib/shops'
import type { Lang } from '@/lib/model'
import SignForm from './SignForm'
import styles from './sign.module.css'

export default function AuthPage({
  lang,
  mode,
}: {
  lang: Lang
  mode: 'login' | 'register' | 'recover'
}) {
  async function submit(prev: SignState, form: FormData) {
    'use server'
    if (form.get('stage') === 'back') return {}
    return authenticate(mode, lang, prev, form)
  }
  return (
    <main className={styles.main}>
      <header>
        <Brand lang={lang} />
        <Language lang={lang} />
      </header>
      <SignForm lang={lang} mode={mode} submit={submit} local={local} />
      <div className={styles.help}>
        <strong>{lang === 'hi' ? 'मदद चाहिए?' : 'Need help?'}</strong>
        <Enquiry hi={lang === 'hi'} />
      </div>
    </main>
  )
}

import AuthPage from '../login/AuthPage'

export const metadata = { robots: { index: false, follow: false } }
export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  return <AuthPage lang={lang === 'hi' ? 'hi' : 'en'} mode="register" />
}

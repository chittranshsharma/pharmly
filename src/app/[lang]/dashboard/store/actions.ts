'use server'
import { identity } from '@/lib/cases'
import sharp from 'sharp'
import { revalidatePath } from 'next/cache'
import { assertOrigin, requireAccount } from '@/lib/auth'
import { local, updateShop, getShop } from '@/lib/shops'
import { change } from '@/lib/db'
import { districts } from '@/lib/districts'
import { plans, type Profile } from '@/lib/model'
import { z } from 'zod'
const required = z.string().trim().min(1).max(160)
const mobile = z.string().regex(/^[6-9]\d{9}$/)
const details = z.object({
  name: required,
  address: required,
  district: z.enum(districts),
  phone: mobile,
  whatsapp: mobile.or(z.literal('')),
  holder: required,
  pharmacist: required,
  registration: required,
  council: required,
  qualification: z.string().max(80),
  licences: z
    .array(
      z.object({
        number: required,
        form: required,
        expiry: z.iso.date().refine((d) => Date.parse(d + 'T23:59:59+05:30') > Date.now()),
      }),
    )
    .min(1)
    .max(12),
})
async function image(value: FormDataEntryValue | null, previous: string) {
  if (!(value instanceof File) || !value.size) return previous
  if (value.size > 5000000) throw Error('image')
  const source = sharp(Buffer.from(await value.arrayBuffer()), { limitInputPixels: 20e6 })
  const { format } = await source.metadata()
  if (format !== 'png' && format !== 'jpeg') throw Error('image')
  const data = await source
    .rotate()
    .resize({ width: 400, height: 400, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer()
  return 'data:image/webp;base64,' + data.toString('base64')
}
export async function saveProfile(
  lang: string,
  expected: string,
  _state: { error?: string; saved?: boolean },
  fd: FormData,
) {
  const a = await requireAccount(lang),
    h = lang === 'hi'
  await assertOrigin()
  if (a.role !== 'owner') throw Error('Forbidden')
  const shop = await getShop(a.shopId)
  if (identity(shop) !== expected)
    return { error: h ? 'कृपया पेज दोबारा खोलें।' : 'The shop changed. Reload before editing.' }
  const slug = shop.slug || String(fd.get('slug')).trim().toLowerCase()
  if (!/^[a-z0-9][a-z0-9-]{2,39}$/.test(slug) || slug === 'sample')
    return {
      error: h
        ? 'वेबसाइट का पता जाँचें।'
        : 'Choose a different address, 3–40 lowercase letters, digits or hyphens.',
    }
  const raw = Object.fromEntries(fd)
  const check = details.safeParse({
    ...raw,
    whatsapp: shop.tier === 'Basic' ? '' : raw.whatsapp || '',
    licences: fd
      .getAll('number')
      .map((number, i) => ({ number, form: fd.getAll('form')[i], expiry: fd.getAll('expiry')[i] })),
  })
  if (!check.success || !fd.has('consent'))
    return {
      error: h
        ? 'मोबाइल, लाइसेंस की तारीख और सभी फ़ील्ड जाँचें।'
        : 'Check all fields, including public phone, licence expiry and publication consent.',
    }
  let p: Profile
  try {
    p = {
      ...shop.profile,
      ...check.data,
      hospital: fd.has('hospital'),
      photo: await image(fd.get('photo'), shop.profile.photo),
      logo: shop.tier === 'Basic' ? '' : await image(fd.get('logo'), shop.profile.logo),
    }
    if (!p.photo) throw Error('Photo missing')
  } catch {
    return {
      error: h
        ? 'JPG या PNG फ़ोटो चुनें, अधिकतम 5 MB।'
        : 'A pharmacist photo is required. Use JPG or PNG up to 5 MB and 20 megapixels.',
    }
  }
  if ((await change<string>('slug:' + slug, (old) => old || shop.id)) !== shop.id)
    return { error: h ? 'यह पता लिया जा चुका है।' : 'This address is taken. Try another.' }
  try {
    await updateShop(shop.id, (s) => {
      if ((s.slug && s.slug !== slug) || s.tier !== shop.tier || identity(s) !== expected)
        throw Error('stale')
      return {
        ...s,
        slug,
        profile: p,
        approved: local,
        published: false,
        version: s.version + Number(s.profile.hospital !== p.hospital),
      }
    })
  } catch {
    return { error: h ? 'पेज फिर से खोलें।' : 'Details changed elsewhere. Reload before saving.' }
  }
  revalidatePath('/' + lang + '/dashboard', 'layout')
  return { saved: true }
}
export async function togglePublished(lang: string, slug: string, target: boolean, expected: string) {
  await assertOrigin()
  const a = await requireAccount(lang)
  if (a.role !== 'owner') throw Error('Forbidden')
  await updateShop(a.shopId, (s) => {
    if (
      identity(s) !== expected ||
      s.slug !== slug ||
      !s.slug ||
      (target &&
        (s.items.length > plans[s.tier].limit ||
          !s.approved ||
          s.held ||
          s.until <= Date.now() ||
          s.profile.licences.some((l) => Date.parse(l.expiry + 'T23:59:59+05:30') <= Date.now())))
    )
      throw Error('Check plan, review and licence')
    return { ...s, published: target }
  })
  revalidatePath('/' + lang + '/dashboard', 'layout')
}

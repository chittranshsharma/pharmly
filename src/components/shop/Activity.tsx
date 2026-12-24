'use client'

import { useEffect } from 'react'

function optOut() {
  return (
    navigator.doNotTrack === '1' ||
    ('globalPrivacyControl' in navigator && navigator.globalPrivacyControl)
  )
}

export function count(url: string, payload: object) {
  if (!url || optOut()) return
  void fetch(url + '/metrics', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    credentials: 'omit',
    referrerPolicy: 'same-origin',
    keepalive: true,
  }).catch(() => {})
}

export function Visit({ path }: { path: string }) {
  useEffect(() => {
    function onView() {
      if (document.visibilityState !== 'visible' || optOut()) return
      try {
        const key = 'pharmly-visit:' + path.split('/').at(-1)
        const day = String(Math.floor((Date.now() + 19800000) / 86400000))
        if (sessionStorage.getItem(key) === day) return
        sessionStorage.setItem(key, day)
        count(path, { type: 'visit' })
      } catch {
        /* Skip counts when browser storage is blocked. */
      }
    }
    onView()
    document.addEventListener('visibilitychange', onView)
    return () => document.removeEventListener('visibilitychange', onView)
  }, [path])
  return null
}

import type { NextConfig } from 'next'
const config: NextConfig = {
  agentRules: false,
  devIndicators: false,
  poweredByHeader: false,
  serverExternalPackages: ['@e965/xlsx', 'postgres', 'sharp', 'nodemailer'],
  outputFileTracingIncludes: { '/*': ['./node_modules/@e965/xlsx/**', './node_modules/papaparse/**'] },
  experimental: { agentUpgrade: false, serverActions: { bodySizeLimit: '12mb' } },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'same-origin' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ]
  },
  async redirects() {
    return [{ source: '/', destination: '/en', permanent: false }]
  },
}
export default config

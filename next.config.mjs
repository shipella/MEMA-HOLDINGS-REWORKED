/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ['@prisma/client'],
  async redirects() {
    return [
      { source: '/m2m/fwa', destination: '/m2m#shop', permanent: true },
      { source: '/m2m/vodafibre', destination: '/m2m#fibre', permanent: true },
      { source: '/m2m/sme', destination: '/m2m#enquire', permanent: true },
      { source: '/m2m/iot', destination: '/m2m#enquire', permanent: true },
      { source: '/lipa/register', destination: '/lipa#enquire', permanent: true },
      { source: '/request-service', destination: '/contact', permanent: true },
      { source: '/solutions', destination: '/services', permanent: true },
    ]
  },
  images: {
    unoptimized: false,
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'hebbkx1anhila5yf.public.blob.vercel-storage.com',
        pathname: '/**',
      },
    ],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
  },
  async headers() {
    return [
      ...['/api/auth/:path*', '/api/crm/:path*', '/api/leads', '/api/opportunities', '/api/orders'].map(source => ({
        source,
        headers: [{ key: 'Cache-Control', value: 'private, no-store' }],
      })),
      {
        source: '/:path*',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              // Minimal: no unsafe-eval, no https: wildcard in script/style.
              // 'unsafe-inline' retained only for Next.js runtime/styles.
              process.env.NODE_ENV === 'development'
                ? "script-src 'self' 'unsafe-inline' 'unsafe-eval'"
                : "script-src 'self' 'unsafe-inline'",
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
              "img-src 'self' data: blob: https://hebbkx1anhila5yf.public.blob.vercel-storage.com https://tile.openstreetmap.org",
              "font-src 'self' data: https://vodacom.co.tz https://fonts.gstatic.com",
              `connect-src 'self' https://fonts.googleapis.com https://vodacom.co.tz${process.env.NODE_ENV === 'development' ? ' ws: wss:' : ''}`,
              "media-src 'self'",
              "frame-src 'self' https://www.google.com https://maps.google.com",
              "object-src 'none'",
              "base-uri 'self'",
              "frame-ancestors 'none'",
            ].join('; '),
          },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ];
  },
}

export default nextConfig

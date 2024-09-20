/** @type {import('next').NextConfig} */

// Where the Django server runs, for example https://my-api.onrender.com. This is the only setting a
// hosted front end needs. API calls then go through /backend on this app's own domain, so the login
// cookies set by the back end reach the browser. WebSockets connect to the back end directly.
const backendOrigin = process.env.BACKEND_ORIGIN?.replace(/\/$/, '');

const nextConfig = {
  ...(backendOrigin && {
    env: {
      NEXT_PUBLIC_BACKEND_HOST: '/backend',
      NEXT_PUBLIC_BACKEND_WS_HOST: backendOrigin.replace(/^http/, 'ws'),
    },
  }),
  async rewrites() {
    return backendOrigin ? [{ source: '/backend/:path*', destination: `${backendOrigin}/:path*` }] : [];
  },
  // Pictures, fonts and models have no version in their name, so browsers keep them for a day and then
  // go on showing them while they look for a newer one.
  async headers() {
    return [
      {
        source: '/:folder(assets|fonts|3D)/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=2592000' }],
      },
    ];
  },
  // A back end on a free plan can need a minute to wake up. The default gives up after 30 seconds.
  experimental: { proxyTimeout: 120_000 },
  compress: true,
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
      },
      { hostname: 'cdn.cloudflare.steamstatic.com' },
      { hostname: 'ddragon.leagueoflegends.com' },
      { hostname: 'lh3.googleusercontent.com' },
      { hostname: 'cdn.intra.42.fr' },
      { hostname: 'avatars.githubusercontent.com' },
    ],
  },
  reactStrictMode: false,
};

export default nextConfig;

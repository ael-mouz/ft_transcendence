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

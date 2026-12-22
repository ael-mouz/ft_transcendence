/** @type {import('next').NextConfig} */

// Where the Django server runs, for example https://my-api.onrender.com. When it is set, API calls go
// through this app's own domain, so the login cookies set by the back end reach the browser.
const backendOrigin = process.env.BACKEND_ORIGIN?.replace(/\/$/, '');

const nextConfig = {
  async rewrites() {
    // Files in this app, such as /api/upload, are matched before these rewrites.
    return backendOrigin ? [{ source: '/api/:path*', destination: `${backendOrigin}/api/:path*` }] : [];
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

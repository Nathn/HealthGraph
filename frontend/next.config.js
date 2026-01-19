/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  // Configuration pour Docker
  eslint: {
    // Ne pas bloquer le build pour des warnings ESLint
    ignoreDuringBuilds: false,
  },
  typescript: {
    // Ignorer les erreurs TypeScript pendant le build (à activer seulement si nécessaire)
    ignoreBuildErrors: false,
  },
};

export default nextConfig;

import type { NextConfig } from "next";
import path from "path";

// Next infiere la raíz del proyecto buscando el lockfile más cercano hacia arriba.
// En el servidor existe /home/admin/pnpm-lock.yaml, así que tomaba /home/admin como
// raíz y el build standalone quedaba anidado en
// .next/standalone/actions-runner/_work/.../server.js. Fijar la raíz aquí deja
// server.js y .next/ directamente en .next/standalone/.
const projectRoot = path.join(__dirname);

// En desarrollo Next bloquea los recursos de /_next pedidos desde un host distinto
// a localhost. El panel se prueba en admin.localhost:3000 (NEXT_PUBLIC_ADMIN_URL).
const devAdminHost = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_ADMIN_URL ?? "").hostname;
  } catch {
    return "admin.localhost";
  }
})();

// Imágenes servidas por la API del entorno que se está compilando (p. ej. staging)
const apiImagePatterns = (() => {
  try {
    const url = new URL(process.env.NEXT_PUBLIC_API_URL ?? "");
    const base = url.pathname.replace(/\/+$/, "");
    return ["products", "protocols"].map((folder) => ({
      protocol: url.protocol === "http:" ? ("http" as const) : ("https" as const),
      hostname: url.hostname,
      port: url.port,
      pathname: `${base}/static/${folder}/**`,
    }));
  } catch {
    return [];
  }
})();

const nextConfig: NextConfig = {
  reactStrictMode: true,
  allowedDevOrigins: [devAdminHost, "*.localhost"],
  output: 'standalone',
  outputFileTracingRoot: projectRoot,
  // Turbopack (build por defecto en Next 16) debe usar la misma raíz.
  turbopack: { root: projectRoot },
  
  // Optimizaciones para producción
  compress: true,
  poweredByHeader: false,
  
  // Configuración de imágenes para desarrollo y producción
  images: {
    remotePatterns: [
      ...apiImagePatterns,
      // Desarrollo local
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '8000',
        pathname: '/static/products/**',
      },
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '8000',
        pathname: '/static/protocols/**',
      },
      // Producción HTTPS
      {
        protocol: 'https',
        hostname: 'cisnaturatienda.com',
        pathname: '/static/products/**',
      },
      {
        protocol: 'https',
        hostname: 'cisnaturatienda.com',
        pathname: '/static/protocols/**',
      },
      // Alternativa con www (si aplica)
      {
        protocol: 'https',
        hostname: 'www.cisnaturatienda.com',
        pathname: '/static/products/**',
      },
      {
        protocol: 'https',
        hostname: 'www.cisnaturatienda.com',
        pathname: '/static/protocols/**',
      },
      // Google User Profile Images
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
        pathname: '/a/**',
      },
    ],
    // Formatos modernos
    formats: ['image/avif', 'image/webp'],
    // Tamaños permitidos para optimización
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
  },
  
  // Headers de seguridad para producción
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on'
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN'
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff'
          },
          {
            key: 'Referrer-Policy',
            value: 'origin-when-cross-origin'
          },
        ],
      },
    ];
  },
};

export default nextConfig;

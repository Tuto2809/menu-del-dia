/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Se fijan en el build para que también estén disponibles en el middleware (Edge),
  // que en Vercel no lee los archivos .env en tiempo de ejecución.
  // Solo se usan en código de servidor (middleware y rutas /api), nunca en el navegador.
  env: {
    APP_SESSION_SECRET: process.env.APP_SESSION_SECRET,
    APP_PIN: process.env.APP_PIN,
    APP_DB_SECRET: process.env.APP_DB_SECRET,
    SUPABASE_URL: process.env.SUPABASE_URL,
    SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY,
    GMAIL_USER: process.env.GMAIL_USER,
    GMAIL_APP_PASSWORD: process.env.GMAIL_APP_PASSWORD,
  },
};
export default nextConfig;

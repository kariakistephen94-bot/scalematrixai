/** @type {import('next').NextConfig} */
const nextConfig = {
  // The registration route attaches the class schedule PDF, so it must ship with that route.
  outputFileTracingIncludes: {
    "/api/training/registrations": ["./assets/training/*.pdf"],
  },
};

export default nextConfig;

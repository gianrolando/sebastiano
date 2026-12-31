import type { NextConfig } from 'next';
const nextConfig:NextConfig={...(process.env.SEBASTIANO_STANDALONE==='1'?{output:'standalone' as const}:{}),poweredByHeader:false};
export default nextConfig;

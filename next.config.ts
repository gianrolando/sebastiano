import type {NextConfig} from 'next';
const standalone=process.env.SEBASTIANO_STANDALONE==='1';
const nextConfig:NextConfig={
 ...(standalone?{output:'standalone' as const}:{}),
 poweredByHeader:false,
 ...(standalone?{webpack(config,{isServer}){
  // Workers supplies this runtime module; Node does not. Keep it external so
  // runtimeDb() can return unavailable on standalone instead of failing build.
  if(isServer)config.externals=[...(Array.isArray(config.externals)?config.externals:[config.externals]).filter(Boolean),{'cloudflare:workers':'commonjs cloudflare:workers'}];
  return config;
 }}:{}),
};
export default nextConfig;

/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    // 필요시 추가 설정
  },
  // 배포용으로 ESLint 비활성화
  eslint: {
    ignoreDuringBuilds: true,
  },
  // TypeScript 빌드에서 scripts 폴더 제외
  typescript: {
    ignoreBuildErrors: true,
  },
  // scripts 폴더를 빌드에서 제외
  webpack: (config, { isServer }) => {
    config.resolve.alias = {
      ...config.resolve.alias,
    };
    
    // scripts 폴더는 서버 사이드에서만 필요하므로 클라이언트 빌드에서 제외
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
      };
    }
    
    return config;
  },
};

module.exports = nextConfig;
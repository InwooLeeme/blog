import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // simple-icons 사용한 아이콘만 번들되도록 import 최적화
    optimizePackageImports: ["simple-icons"],
  },
  async redirects() {
    return [
      // 헤더 라벨이 "Profile"이라 실제 경로(/about)를 추측해 들어오는 경우를 위한 안전망
      { source: "/profile", destination: "/about", permanent: true },
      // 지식 지도 페이지를 없앴으므로, 예전 링크로 들어오면 블로그 목록으로 보낸다
      { source: "/graph", destination: "/blog", permanent: true },
      // 태그 정리로 없어진 태그 페이지 (README의 태그 규칙 참고)
      { source: "/blog/tags/PS", destination: "/blog?kind=solve-log", permanent: true },
      ...[
        ["algorithm", "알고리즘"],
        ["Dijkstra", "다익스트라"],
        ["prefix-sum", "누적 합"],
      ].map(([from, to]) => ({
        source: `/blog/tags/${from}`,
        destination: `/blog/tags/${encodeURIComponent(to)}`,
        permanent: true,
      })),
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "inwooleeme.github.io",
        pathname: "/assets/**",
      },
    ],
  },
};

export default nextConfig;

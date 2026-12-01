import type { NextConfig } from "next"

import { config } from "./lib/config"

const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        source: "/cek-plagiarisme/turnitin",
        destination: "/cek-plagiarisme/plagiarisme",
        permanent: true,
      },
      {
        source: "/images/plagiarism/banner-turnitin-770cddf96c.png",
        destination: "/images/plagiarism/banner-plagiarisme-770cddf96c.png",
        permanent: true,
      },
    ]
  },
  /** Short links in WhatsApp messages (`/s/<code>`) are resolved by the API. */
  async rewrites() {
    return [
      {
        source: "/s/:code",
        destination: `${config.apiUrl.replace(/\/$/, "")}/s/:code`,
      },
    ]
  },
}

export default nextConfig

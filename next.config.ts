import type { NextConfig } from "next";
import { withPayload } from "@payloadcms/next/withPayload";

const config: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  htmlLimitedBots: /.*/,
  async redirects() {
    return [
      { source: "/catalog", destination: "/", permanent: true },
      { source: "/belgorod", destination: "/", permanent: true },
      { source: "/belgorod/prostitutki", destination: "/", permanent: true },
      { source: "/belgorod/shlyuhi", destination: "/", permanent: true },
    ];
  },
};

export default withPayload(config);

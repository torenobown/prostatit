import { generatePageMetadata, RootPage } from "@payloadcms/next/views";
import config from "@/payload.config";
import { importMap } from "../importMap";

type Props = {
  params: Promise<{ segments: string[] }>;
  searchParams: Promise<Record<string, string | string[]>>;
};

export function generateMetadata({ params, searchParams }: Props) {
  return generatePageMetadata({ config, params, searchParams });
}

export default function CmsPage({ params, searchParams }: Props) {
  return RootPage({ config, importMap, params, searchParams });
}

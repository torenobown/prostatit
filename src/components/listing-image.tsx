import { mediaUrl } from "@/catalog/media";

const widths = [320, 480, 640, 960, 1280];

export function ListingImage({ image, eager = false, sizes }: {
  image: { objectKey: string; alt: string };
  eager?: boolean;
  sizes: string;
}) {
  const { objectKey, alt } = image;
  return (
    // imgproxy supplies the responsive variants directly.
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={alt} src={mediaUrl(objectKey, 640, 480)} sizes={sizes}
      srcSet={widths.map((width) => `${mediaUrl(objectKey, width, width * 0.75)} ${width}w`).join(", ")}
      width={640} height={480} loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : "auto"} decoding="async"
      className="aspect-4/3 w-full rounded-lg bg-moss-light object-cover"
    />
  );
}

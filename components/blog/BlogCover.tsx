import Image, { getImageProps } from "next/image";
import { blogPlaceholder, type BlogCoverFormat } from "../../lib/blogPlaceholder";
import { canOptimizeImage } from "../../lib/imageSource";

type Props = {
  src?: string;
  category: string;
  alt?: string;
  format?: BlogCoverFormat;
  sizes?: string;
  /** Above the fold: fetched immediately instead of lazily. */
  eager?: boolean;
  /** The route's LCP image: preloaded from <head> at high priority. */
  lcp?: boolean;
  className?: string;
};

/** Post cover, or the category artwork when a post has none. Fills its positioned parent. */
export function BlogCover({ src, category, alt = "", format = "card", sizes = "100vw", eager = false, lcp = false, className = "" }: Props) {
  const image = src?.trim();
  const imgClass = `object-cover ${className}`.trim();

  if (image || format !== "hero") {
    const loadProps = lcp ? { preload: true, fetchPriority: "high" as const } : eager ? { loading: "eager" as const } : {};
    return (
      <span className="absolute inset-0 block" data-blog-cover={image ? "original" : "placeholder"}>
        <Image
          src={image || blogPlaceholder(category, format).src}
          alt={image ? alt : ""}
          fill
          sizes={sizes}
          unoptimized={image ? !canOptimizeImage(image) : undefined}
          className={imgClass}
          {...loadProps}
        />
      </span>
    );
  }

  // Placeholder hero: the wide crop from 640px, the card crop below it (art
  // direction). A viewport-dependent source cannot be preloaded, so the LCP
  // case loads eagerly at high priority instead.
  const shared = { alt: "", fill: true, sizes } as const;
  const { props: { srcSet: wide } } = getImageProps({ ...shared, src: blogPlaceholder(category, "hero").src });
  const { props } = getImageProps({
    ...shared,
    src: blogPlaceholder(category, "card").src,
    className: imgClass,
    ...(lcp || eager ? { loading: "eager" as const } : {}),
    ...(lcp ? { fetchPriority: "high" as const } : {}),
  });
  return (
    <span className="absolute inset-0 block" data-blog-cover="placeholder">
      <picture>
        <source media="(min-width: 640px)" srcSet={wide} sizes={sizes} />
        {/* getImageProps() output: optimized like next/image, documented for art direction. */}
        <img {...props} alt="" />
      </picture>
    </span>
  );
}

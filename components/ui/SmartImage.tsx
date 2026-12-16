import Image from "next/image";
import variants from "@/lib/image-variants.json";

type Variant = { w: number; h: number; avif: { f: string; w: number }[] };

const VARIANTS = variants as Record<string, Variant>;

function localVariant(src: string): Variant | undefined {
  const match = /^\/images\/([0-9a-f]{16})\.webp$/.exec(src);
  return match ? VARIANTS[match[1]] : undefined;
}

/**
 * Pre-encoded AVIF candidates for a local gallery asset, or null when the
 * source is a remote upload that must go through the image optimizer.
 */
export function localImageSrcSet(src: string): { srcSet: string; w: number; h: number } | null {
  const variant = localVariant(src);
  if (!variant) return null;
  return {
    srcSet: variant.avif.map((entry) => `/images/${entry.f} ${entry.w}w`).join(", "),
    w: variant.w,
    h: variant.h,
  };
}

type SmartImageProps = {
  src: string;
  alt: string;
  /** Classes for the sizing wrapper (aspect ratio, rounding, etc.) */
  className?: string;
  /** Classes for the <img> itself */
  imgClassName?: string;
  priority?: boolean;
  sizes?: string;
};

/**
 * Responsive image with a warm skeleton placeholder. Local gallery assets are
 * served as pre-encoded AVIF straight from the CDN (no optimizer round-trip);
 * remote uploads still go through next/image.
 */
export function SmartImage({
  src,
  alt,
  className = "",
  imgClassName = "",
  priority = false,
  sizes = "(max-width: 768px) 100vw, 50vw",
}: SmartImageProps) {
  const local = localImageSrcSet(src);

  if (local) {
    return (
      <div className={`img-skeleton relative overflow-hidden ${className}`}>
        <picture>
          <source type="image/avif" srcSet={local.srcSet} sizes={sizes} />
          <img
            src={src}
            width={local.w}
            height={local.h}
            alt={alt}
            loading={priority ? "eager" : "lazy"}
            decoding={priority ? "sync" : "async"}
            fetchPriority={priority ? "high" : undefined}
            className={`absolute inset-0 h-full w-full object-cover ${imgClassName}`}
          />
        </picture>
      </div>
    );
  }

  return (
    <div className={`img-skeleton relative overflow-hidden ${className}`}>
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        className={`object-cover ${imgClassName}`}
      />
    </div>
  );
}
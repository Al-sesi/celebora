import Image from "next/image";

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
 * Responsive image with a warm skeleton placeholder. Uses next/image for
 * automatic resizing, modern formats and lazy loading.
 */
export function SmartImage({
  src,
  alt,
  className = "",
  imgClassName = "",
  priority = false,
  sizes = "(max-width: 768px) 100vw, 50vw",
}: SmartImageProps) {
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
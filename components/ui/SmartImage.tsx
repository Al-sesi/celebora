/* eslint-disable @next/next/no-img-element */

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
 * A robust image element with a warm skeleton placeholder behind it. Remote
 * celebration photography is loaded lazily by default for fast first paint.
 */
export function SmartImage({
  src,
  alt,
  className = "",
  imgClassName = "",
  priority = false,
}: SmartImageProps) {
  return (
    <div className={`img-skeleton relative overflow-hidden ${className}`}>
      <img
        src={src}
        alt={alt}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        fetchPriority={priority ? "high" : "auto"}
        className={`h-full w-full object-cover ${imgClassName}`}
      />
    </div>
  );
}

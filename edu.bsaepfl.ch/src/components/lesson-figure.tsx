interface LessonFigureProps {
  src: string;
  alt: string;
  caption?: string;
  className?: string;
}

/**
 * Static SVG or image for lesson pages; keeps dark Excalidraw exports readable.
 */
export function LessonFigure({
  src,
  alt,
  caption,
  className,
}: LessonFigureProps) {
  return (
    <figure className={`my-8 ${className ?? ""}`}>
      <div className="rounded-xl border border-[var(--color-border)] bg-[#121212] overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} className="w-full h-auto block" />
      </div>
      {caption ? (
        <figcaption className="mt-2 text-sm text-[var(--color-text-muted)] text-center leading-relaxed">
          {caption}
        </figcaption>
      ) : null}
    </figure>
  );
}

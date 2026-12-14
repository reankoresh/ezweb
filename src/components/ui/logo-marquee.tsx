'use client';

import { cn } from '@/lib/utils';

export type Logo = {
  src: string;
  alt: string;
  width?: number;
  height?: number;
};

export interface LogoMarqueeProps {
  logos: Logo[];
  className?: string;
  /** Segundos que tarda una vuelta completa. */
  speed?: number;
}

/**
 * Marquee infinito de logos, sin dependencias externas.
 * Duplica la lista y anima con CSS (translateX -50%) para un bucle continuo.
 */
export function LogoMarquee({ logos, className, speed = 45 }: LogoMarqueeProps) {
  const items = [...logos, ...logos];

  return (
    <div
      className={cn(
        'group relative mx-auto max-w-7xl overflow-hidden py-4',
        'mask-[linear-gradient(to_right,transparent,black_15%,black_85%,transparent)]',
        className,
      )}
    >
      <div
        className="animate-marquee flex w-max items-center gap-12 group-hover:[animation-play-state:paused]"
        style={{ animationDuration: `${speed}s` }}
      >
        {items.map((logo, i) => (
          <img
            key={`${logo.alt}-${i}`}
            src={logo.src}
            alt={logo.alt}
            width={logo.width}
            height={logo.height}
            loading="lazy"
            className="pointer-events-none h-5 w-auto shrink-0 select-none opacity-70 md:h-6 dark:brightness-0 dark:invert"
          />
        ))}
      </div>
    </div>
  );
}

LogoMarquee.displayName = 'LogoMarquee';
export default LogoMarquee;

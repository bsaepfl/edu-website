"use client";

import { useEffect, useRef } from "react";
import { Brain } from "lucide-react";

/**
 * Smooth filled-white blob with the exact same cursor parallax as the BSA logo
 * on the main site (see website/components/hero.tsx): the wrapper eases toward
 * the pointer by up to 12px, with a gyroscope fallback on mobile.
 */
export function HeroMark({ className }: { className?: string }) {
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const maxMove = 12;

    const handleMove = (e: MouseEvent) => {
      const rect = wrap.getBoundingClientRect();
      const dx = (e.clientX - rect.left - rect.width / 2) / rect.width;
      const dy = (e.clientY - rect.top - rect.height / 2) / rect.height;
      wrap.style.transform = `translate(${dx * maxMove}px, ${dy * maxMove}px)`;
    };

    const handleOrientation = (e: DeviceOrientationEvent) => {
      const x = (e.gamma || 0) / 45;
      const y = (e.beta || 0) / 45;
      wrap.style.transform = `translate(${x * maxMove}px, ${(y - 0.5) * maxMove}px)`;
    };

    window.addEventListener("mousemove", handleMove, { passive: true });

    const doe = DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<string>;
    };
    if (typeof doe.requestPermission === "function") {
      const requestOnTap = () => {
        doe
          .requestPermission!()
          .then((state: string) => {
            if (state === "granted") {
              window.addEventListener("deviceorientation", handleOrientation, {
                passive: true,
              });
            }
          })
          .catch(() => {});
        window.removeEventListener("touchstart", requestOnTap);
      };
      window.addEventListener("touchstart", requestOnTap, { once: true });
    } else {
      window.addEventListener("deviceorientation", handleOrientation, {
        passive: true,
      });
    }

    return () => {
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("deviceorientation", handleOrientation);
    };
  }, []);

  return (
    <div
      ref={wrapRef}
      className={`transition-transform duration-200 ease-out ${className ?? ""}`}
    >
      <Brain strokeWidth={1.6} className="h-full w-full text-zinc-100" />
    </div>
  );
}

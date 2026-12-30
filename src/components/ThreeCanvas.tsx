import React, { useEffect, useRef, useState } from 'react';
import { Box } from 'lucide-react';
import { hasWebGLSupport } from '../three/engine';

export interface SceneMountHandle {
  update?: (data: unknown) => void;
  dispose: () => void;
}

interface ThreeCanvasProps {
  className?: string;
  ariaLabel: string;
  fallbackTitle?: string;
  fallbackSubtitle?: string;
  onMount: (container: HTMLElement) => (() => void) | void;
  children?: React.ReactNode;
}

export const ThreeCanvas: React.FC<ThreeCanvasProps> = ({
  className = 'w-full h-[360px]',
  ariaLabel,
  fallbackTitle = 'Interactive 3D Viewport',
  fallbackSubtitle = 'WebGL rendering is unavailable on this device. All controls remain fully active.',
  onMount,
  children,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const onMountRef = useRef(onMount);
  onMountRef.current = onMount;
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    if (!hasWebGLSupport()) {
      setFailed(true);
      setLoading(false);
      return;
    }

    let cleanup: (() => void) | void;
    try {
      cleanup = onMountRef.current(el);
    } catch {
      setFailed(true);
      setLoading(false);
      return;
    }

    const canvas = el.querySelector('canvas');
    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setFailed(true);
      setLoading(false);
    };
    canvas?.addEventListener('webglcontextlost', handleContextLost);

    const readyRaf = window.requestAnimationFrame(() => {
      setLoading(false);
    });

    return () => {
      window.cancelAnimationFrame(readyRaf);
      canvas?.removeEventListener('webglcontextlost', handleContextLost);
      if (cleanup) cleanup();
    };
  }, []);

  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-[#24344D] bg-[#050811] ${className}`}
      role="region"
      aria-label={ariaLabel}
    >
      {failed ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center bg-[radial-gradient(circle_at_50%_40%,rgba(0,229,255,0.12),#050811_70%)]">
          <div className="w-12 h-12 rounded-xl bg-[#0D1A2D] border border-[#00E5FF]/40 flex items-center justify-center text-[#00E5FF]">
            <Box className="w-6 h-6" />
          </div>
          <p className="font-display font-bold text-base text-[#E6E9F5]">{fallbackTitle}</p>
          <p className="text-xs text-[#9AB0C4] max-w-sm leading-relaxed">{fallbackSubtitle}</p>
        </div>
      ) : (
        <>
          <div ref={mountRef} className="absolute inset-0 w-full h-full" />
          {loading && (
            <div
              className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-2.5 bg-[#050811]/90 transition-opacity duration-300"
              role="status"
              aria-live="polite"
            >
              <div className="w-8 h-8 rounded-full border-2 border-[#00E5FF]/25 border-t-[#00E5FF] animate-spin" />
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#9AB0C4]">
                Initializing 3D Viewport
              </span>
            </div>
          )}
        </>
      )}
      {children}
    </div>
  );
};

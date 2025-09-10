// src/components/SplineScene.tsx
import React, { memo, useEffect, useRef, useLayoutEffect, useState } from "react";
import { resizeCanvasToDisplaySize, safeDestroySplineApp, createCanvasResizeObserver } from '@/lib/webgl-utils';

export interface SplineSceneProps {
  className?: string;
  sceneUrl: string;
  /** Cap devicePixelRatio to reduce GPU load (default 1.75) */
  maxDpr?: number;
}

/**
 * SplineScene
 * - Dynamically loads Spline runtime from CDN when mounted
 * - Caps DPR for perf, observes resize, pauses on tab hidden
 * - Fully destroys the Spline app on unmount
 * - Properly resizes canvas before WebGL initialization
 */
export const SplineScene = memo(function SplineScene({
  className = "",
  sceneUrl,
  maxDpr = 1.75,
}: SplineSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const appRef = useRef<any>(null);
  const [canvasReady, setCanvasReady] = useState(false);

  // Resize canvas to display size before WebGL initialization
  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    // Ensure canvas has actual dimensions before proceeding
    const resizeCanvas = () => {
      const resized = resizeCanvasToDisplaySize(canvas);
      console.log(`SplineScene canvas resized to ${canvas.width}×${canvas.height}`);
      return canvas.width > 0 && canvas.height > 0;
    };
    
    // Try to resize immediately
    if (resizeCanvas()) {
      setCanvasReady(true);
    } else {
      // If canvas has zero size, wait for next frame and try again
      const checkSize = () => {
        if (resizeCanvas()) {
          setCanvasReady(true);
        } else {
          requestAnimationFrame(checkSize);
        }
      };
      requestAnimationFrame(checkSize);
    }
  }, []);

  // Initialize Spline only after canvas is properly sized
  useEffect(() => {
    if (!canvasReady || !canvasRef.current) return;

    let canceled = false;
    let removeVisibility: (() => void) | null = null;

    async function init() {
      if (!canvasRef.current || canceled) return;
      
      // Final validation: ensure canvas has valid dimensions
      if (canvasRef.current.width === 0 || canvasRef.current.height === 0) {
        console.error('SplineScene canvas has zero dimensions, cannot initialize Spline');
        return;
      }
      
      try {
        // Ensure canvas has minimum size before WebGL initialization
        resizeCanvasToDisplaySize(canvasRef.current);

        const mod = await import(
          "https://unpkg.com/@splinetool/runtime@1.10.51/build/runtime.js"
        );
        if (canceled) return;

        const { Application } = mod as { Application: any };
        const app = new Application(canvasRef.current);

        if (canceled) {
          safeDestroySplineApp(app);
          return;
        }

        // Cap DPR for perf on hi-DPI displays
        const desired = Math.min(window.devicePixelRatio || 1, maxDpr);
        try { app.setPixelRatio?.(desired); } catch {}

        // Load scene
        await app.load(sceneUrl);

        if (!canceled) {
          appRef.current = app;

          // Pause when tab is hidden
          const onVisibility = () => {
            try {
              if (document.hidden) app.pause?.();
              else app.play?.();
            } catch {}
          };
          document.addEventListener("visibilitychange", onVisibility);
          removeVisibility = () => document.removeEventListener("visibilitychange", onVisibility);
        } else {
          safeDestroySplineApp(app);
        }
      } catch (err) {
        console.error("[SplineScene] Failed to init:", err);
      }
    }

    init();

    return () => {
      canceled = true;
      try { removeVisibility?.(); } catch {}
      safeDestroySplineApp(appRef.current);
      appRef.current = null;
    };
  }, [canvasReady, sceneUrl, maxDpr]);

  // Handle window resize events
  useEffect(() => {
    if (!canvasRef.current || !appRef.current) return;

    const handleResize = () => {
      if (canvasRef.current && resizeCanvasToDisplaySize(canvasRef.current)) {
        // Inform Spline of the new size
        if (appRef.current && typeof appRef.current.resize === 'function') {
          appRef.current.resize();
        }
      }
    };

    // Use ResizeObserver for better performance
    const cleanup = createCanvasResizeObserver(canvasRef.current, handleResize);

    // Fallback to window resize for older browsers
    window.addEventListener('resize', handleResize);

    return () => {
      cleanup();
      window.removeEventListener('resize', handleResize);
    };
  }, [canvasReady]);

  return (
    <div className={`relative w-full h-full rounded-2xl ${className}`}>
      <canvas
        ref={canvasRef}
        className="block w-full h-full outline-none"
        style={{ background: "transparent" }}
      />
    </div>
  );
});

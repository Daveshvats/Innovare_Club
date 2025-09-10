import { memo, useRef, useEffect, useLayoutEffect, useState } from "react";
import { resizeCanvasToDisplaySize, safeDestroySplineApp, createCanvasResizeObserver } from '@/lib/webgl-utils';

interface ChessProps {
  className?: string;
}

export const Chess = memo(function Chess({ className = "" }: ChessProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const appRef = useRef<any>(null);
  const [canvasReady, setCanvasReady] = useState(false);

  // Resize canvas to display size before WebGL initialization
  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    // Ensure canvas has actual dimensions before proceeding
    const resizeCanvas = () => {
      const resized = resizeCanvasToDisplaySize(canvas);
      console.log(`Chess canvas resized to ${canvas.width}×${canvas.height}`);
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

    let Application: any;
    let app: any;
    let canceled = false;

    async function init() {
      if (!canvasRef.current || canceled) return;

      // Final validation: ensure canvas has valid dimensions
      if (canvasRef.current.width === 0 || canvasRef.current.height === 0) {
        console.error('Chess canvas has zero dimensions, cannot initialize Spline');
        return;
      }

      try {
        // Ensure canvas has minimum size before WebGL initialization
        resizeCanvasToDisplaySize(canvasRef.current);

        // Dynamically import the Spline runtime ES module from CDN
        // @ts-ignore - Dynamic import from CDN
        const module = await import('https://unpkg.com/@splinetool/runtime@1.10.51/build/runtime.js');
        Application = module.Application;

        if (canceled) return;

        // Initialize the 3D app on the canvas
        app = new Application(canvasRef.current);

        if (canceled) {
          safeDestroySplineApp(app);
          return;
        }

        // Load the Spline scene for Chess
        await app.load('https://images.pexels.com/photos/260024/pexels-photo-260024.jpeg?cs=srgb&dl=pexels-pixabay-260024.jpg&fm=jpg');

        if (!canceled) {
          appRef.current = app;
        } else {
          safeDestroySplineApp(app);
        }
      } catch (error) {
        console.error('Failed to load Chess Spline scene:', error);
      }
    }

    init();

    // Cleanup on unmount
    return () => {
      canceled = true;
      safeDestroySplineApp(appRef.current);
      appRef.current = null;
    };
  }, [canvasReady]);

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
    <div
      className={`relative overflow-hidden rounded-2xl w-full h-64 sm:h-80 md:h-96 lg:h-[500px] ${className}`}
    >
      <canvas
        ref={canvasRef}
        className="w-full h-full block outline-none"
        style={{
          background: 'transparent',
          display: 'block',
        }}
      />
    </div>
  );
});

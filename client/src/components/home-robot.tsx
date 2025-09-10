import { memo, useEffect, useRef, useLayoutEffect, useState } from 'react';
import { splineManager } from '@/lib/spline-manager';
import { resizeCanvasToDisplaySize, createCanvasResizeObserver } from '@/lib/webgl-utils';

interface HomeRobotProps {
  className?: string;
}

export const HomeRobot = memo(function HomeRobot({ className = "" }: HomeRobotProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const appRef = useRef<any>(null);
  const [canvasReady, setCanvasReady] = useState(false);

  // Resize canvas to display size before WebGL initialization
  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    let attempts = 0;
    const maxAttempts = 10; // Prevent infinite loops
    
    // Ensure canvas has actual dimensions before proceeding
    const resizeCanvas = () => {
      const resized = resizeCanvasToDisplaySize(canvas);
      console.log(`HomeRobot canvas resized to ${canvas.width}×${canvas.height}`);
      return canvas.width > 0 && canvas.height > 0;
    };
    
    // Try to resize immediately
    if (resizeCanvas()) {
      setCanvasReady(true);
    } else {
      // If canvas has zero size, wait for next frame and try again (with limit)
      const checkSize = () => {
        attempts++;
        if (attempts > maxAttempts) {
          console.warn('HomeRobot: Max resize attempts reached, proceeding anyway');
          setCanvasReady(true);
          return;
        }
        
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
    let app: any;
    let canceled = false;

    async function init() {
      if (!canvasRef.current || canceled) return;

      // Final validation: ensure canvas has valid dimensions
      if (canvasRef.current.width === 0 || canvasRef.current.height === 0) {
        console.error('HomeRobot canvas has zero dimensions, cannot initialize Spline');
        return;
      }

      try {
        // Use spline manager instead of direct loading
        app = await splineManager.createApp(
          canvasRef.current, 
          'https://prod.spline.design/xpETVksa9bPLWNHs/scene.splinecode',
          1.75,
          'home' // Page name for cleanup tracking
        );

        if (!canceled) {
          appRef.current = app;
        } else {
          splineManager.destroyApp(canvasRef.current, 'https://prod.spline.design/xpETVksa9bPLWNHs/scene.splinecode');
        }
      } catch (error) {
        console.error('Failed to load Spline scene:', error);
      }
    }

    init();

    // Cleanup on unmount
    return () => {
      canceled = true;
      if (canvasRef.current) {
        splineManager.destroyApp(canvasRef.current, 'https://prod.spline.design/xpETVksa9bPLWNHs/scene.splinecode');
      }
      appRef.current = null;
    };
  }, [canvasReady]);

  // Handle canvas resizing
  useEffect(() => {
    if (!canvasRef.current || !canvasReady) return;

    let resizeTimeout: NodeJS.Timeout;
    let lastWidth = 0;
    let lastHeight = 0;
    let isResizing = false;

    const handleResize = () => {
      const canvas = canvasRef.current;
      if (!canvas || isResizing) return;

      // Clear any pending resize
      clearTimeout(resizeTimeout);
      
      // Debounce resize calls
      resizeTimeout = setTimeout(() => {
        isResizing = true;
        
        const rect = canvas.getBoundingClientRect();
        const { width, height } = rect;
        
        // Only resize if we have valid dimensions and they're different
        if (width > 0 && height > 0 && (width !== lastWidth || height !== lastHeight)) {
          const resized = resizeCanvasToDisplaySize(canvas);
          
          if (resized) {
            console.log(`HomeRobot canvas resized to ${canvas.width}×${canvas.height}`);
            lastWidth = canvas.width;
            lastHeight = canvas.height;
            
            // Resize the Spline app if it exists
            if (appRef.current && typeof appRef.current.resize === 'function') {
              appRef.current.resize();
            }
          }
        }
        
        isResizing = false;
      }, 50); // Increased debounce time
    };

    // Set up ResizeObserver for the canvas
    const cleanup = createCanvasResizeObserver(canvasRef.current, handleResize);

    // Also listen to window resize events
    window.addEventListener('resize', handleResize);

    return () => {
      clearTimeout(resizeTimeout);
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
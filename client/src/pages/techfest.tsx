// src/pages/techfest.tsx

import React, { useEffect, useState, useRef, memo, useLayoutEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'wouter';
import { HoverBorderGradient } from '@/components/ui/hover-border-gradient';
import { splineManager } from '@/lib/spline-manager';
import { resizeCanvasToDisplaySize, safeDestroySplineApp, createCanvasResizeObserver } from '@/lib/webgl-utils';

const TechFestBackground = memo<{ className?: string }>(function TechFestBackground({ className = "" }) {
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
      console.log(`TechFestBackground canvas resized to ${canvas.width}×${canvas.height}`);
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

    let app: any;
    let canceled = false;

    async function init() {
      if (!canvasRef.current || canceled) return;

      // Final validation: ensure canvas has valid dimensions
      if (canvasRef.current.width === 0 || canvasRef.current.height === 0) {
        console.error('TechFestBackground canvas has zero dimensions, cannot initialize Spline');
        return;
      }

      try {
        // Ensure canvas has minimum size before WebGL initialization
        resizeCanvasToDisplaySize(canvasRef.current);

        // Use spline manager with page tracking
        app = await splineManager.createApp(
          canvasRef.current, 
          'https://prod.spline.design/e3edlM-UvyG2xiRK/scene.splinecode',
          1.75,
          'techfest' // Page name for cleanup tracking
        );

        if (canceled) {
          safeDestroySplineApp(app);
          return;
        }

        // Load the specific Spline scene
        await app.load('https://prod.spline.design/AYO2dvuQ1LGfA3dM/scene.splinecode');

        if (!canceled) {
          appRef.current = app;
        } else {
          safeDestroySplineApp(app);
        }
      } catch (error) {
        console.error('Failed to load TechFest background scene:', error);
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
    <div className={`fixed inset-0 w-full h-full -z-10 ${className}`}>
      <canvas
        ref={canvasRef}
        className="w-full h-full"
        style={{
          background: 'transparent',
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none'
        }}
      />
    </div>
  );
});

type Category = {
  id: string;
  name: string;
  description: string;
  color: string;
  icon: string;
};

const categories: Category[] = [
  {
    id: 'Cultural',
    name: 'Cultural Events',
    description: 'Art, music, dance and creative competitions',
    color: 'purple',
    icon: '🎭'
  },
  {
    id: 'Sports', 
    name: 'Sports Events',
    description: 'Athletic competitions and physical challenges',
    color: 'green',
    icon: '⚽'
  },
  {
    id: 'Technical',
    name: 'Technical Events', 
    description: 'Programming, robotics and technical challenges',
    color: 'blue',
    icon: '💻'
  }
];

const Techfest = memo(function Techfest() {
  const [loading, setLoading] = useState(true);
  const [showCategoryDialog, setShowCategoryDialog] = useState(false);

  useEffect(() => {
    // Simulate loading time for the hero section
    const timer = setTimeout(() => {
      setLoading(false);
    }, 1000);

    return () => {
      clearTimeout(timer);
    };
  }, []);

  const handleCategorySelect = (categoryId: string) => {
    setShowCategoryDialog(false);
    // Navigate to techevents page with category parameter
    window.location.href = `/techfestevents?category=${categoryId}`;
  };

  if (loading) {
    return (
      <div className="h-screen pt-16 bg-gradient-to-br from-tech-light via-background to-gray-50 overflow-hidden">
        <div className="flex h-full items-center justify-center">
          <div className="text-center">
            <div className="text-2xl font-tech font-bold mb-4 text-tech-dark">Loading TechFest...</div>
            <div className="animate-pulse text-tech-grey">Please wait while we load the experience</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen pt-16 overflow-hidden">
      {/* Hero Section */}
      <section
        className="h-full relative overflow-hidden"
        style={{
          height: 'calc(100vh - 4rem)',
          background: 'linear-gradient(135deg, #ffecd2 0%, #fcb69f 25%, #a8edea 50%, #fed6e3 75%, #d299c2 100%)'
        }}
        data-testid="techfest-hero-section"
      >
        {/* Background Spline */}
        <div className="absolute inset-0 z-0">
          <TechFestBackground />
        </div>
        <div className="w-full h-full flex flex-col justify-between sm:justify-center px-4 sm:px-6 lg:px-8 pt-16 sm:pt-0">
          <div className="text-center space-y-4 sm:space-y-6 lg:space-y-8 w-full max-w-4xl mx-auto relative z-20">
            <div className="text-sm font-tech font-bold uppercase tracking-widest text-orange-300/80 mb-4 text-center">
             
            </div>
            {/* rember this contains unique characters if you are seeing this then you dont see them :)*/}
            <motion.h1 
              className="font-tech text-5xl sm:text-6xl md:text-7xl lg:text-8xl xl:text-9xl font-black leading-none mb-2 sm:mb-4 text-center"
              style={{
                background: 'linear-gradient(135deg, #000000 0%, #333333 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text'
              }}
              initial={{ opacity: 1 }}
              animate={{ opacity: 0 }}
              transition={{ duration: 0.1 }}
            >
              "‎‎‎‎‎‎‎‎"
            </motion.h1>
            {/* Animated Scroll Indicator */}
            
          </div>
          
          {/* Button positioned at bottom for mobile, centered for desktop */}
          <motion.div
            initial={{ opacity: 1 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.1 }}
            className="flex justify-center pb-64 sm:pb-0 sm:mt-8"
          >
            <HoverBorderGradient
              as="button"
              onClick={() => setShowCategoryDialog(true)}
              className="px-8 py-4 bg-gradient-to-r from-blue-500 to-purple-500 text-white font-tech font-bold text-lg tracking-wide"
              containerClassName="rounded-full"
              data-testid="button-explore-events"
            >
              EXPLORE EVENTS →
            </HoverBorderGradient>
          </motion.div>
        </div>
      </section>

      {/* Category Selection Dialog */}
      <AnimatePresence>
        {showCategoryDialog && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
            onClick={() => setShowCategoryDialog(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-background rounded-2xl p-4 sm:p-6 md:p-8 max-w-4xl w-full mx-4 shadow-2xl border border-border"
            >
              <div className="text-center mb-6 sm:mb-8">
                <h3 className="font-tech text-xl sm:text-2xl md:text-3xl font-bold text-tech-dark mb-4">
                  Choose Your Category
                </h3>
                <p className="text-tech-grey">
                  Select a category to explore available events
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
                {categories.map((category) => (
                  <button
                    key={category.id}
                    onClick={() => handleCategorySelect(category.id)}
                    className="backdrop-blur-md bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 shadow-xl hover:shadow-2xl p-4 sm:p-6 rounded-xl transition-all text-left group"
                    data-testid={`category-${category.id}`}
                  >
                    <div className="text-2xl sm:text-3xl md:text-4xl mb-3 sm:mb-4 group-hover:scale-110 transition-transform">
                      {category.icon}
                    </div>
                    <h4 className="font-tech text-lg sm:text-xl font-bold text-tech-dark mb-2 group-hover:text-tech-blue transition-colors">
                      {category.name}
                    </h4>
                    <p className="text-tech-grey text-sm leading-relaxed">
                      {category.description}
                    </p>
                    <div className="mt-4 text-xs font-tech uppercase tracking-wider text-tech-blue opacity-0 group-hover:opacity-100 transition-opacity">
                      Explore →
                    </div>
                  </button>
                ))}
              </div>

              <div className="text-center mt-8">
                <button
                  onClick={() => setShowCategoryDialog(false)}
                  className="px-6 py-2 text-tech-grey hover:text-tech-dark font-tech transition-colors"
                  data-testid="button-close-dialog"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});

export default Techfest;
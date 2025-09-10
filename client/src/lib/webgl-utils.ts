/**
 * WebGL utility functions for proper canvas sizing and initialization
 */

/**
 * Resizes a canvas to match its displayed (CSS) size exactly.
 * This ensures WebGL framebuffer attachments always have nonzero dimensions.
 * 
 * @param canvas - The HTMLCanvasElement to resize
 * @returns true if the canvas was resized, false if it was already the correct size
 */
export function resizeCanvasToDisplaySize(canvas: HTMLCanvasElement): boolean {
  // Lookup the size the browser is displaying the canvas in CSS pixels
  const displayWidth = canvas.clientWidth;
  const displayHeight = canvas.clientHeight;

  // Prevent resizing to zero dimensions which causes infinite loops
  if (displayWidth <= 0 || displayHeight <= 0) {
    return false;
  }

  // Check if the canvas size needs to be changed
  if (canvas.width !== displayWidth || canvas.height !== displayHeight) {
    // Make the internal drawing buffer match the CSS size
    canvas.width = displayWidth;
    canvas.height = displayHeight;
    // Canvas resized
    return true;
  }
  return false;
}

/**
 * Ensures a canvas has minimum dimensions before WebGL initialization.
 * This prevents zero-size framebuffer errors.
 * 
 * @param canvas - The HTMLCanvasElement to check
 * @param minWidth - Minimum width (default: 1)
 * @param minHeight - Minimum height (default: 1)
 * @returns true if the canvas was resized to meet minimum requirements
 */
export function ensureMinimumCanvasSize(
  canvas: HTMLCanvasElement, 
  minWidth: number = 1, 
  minHeight: number = 1
): boolean {
  const displayWidth = Math.max(canvas.clientWidth, minWidth);
  const displayHeight = Math.max(canvas.clientHeight, minHeight);

  if (canvas.width !== displayWidth || canvas.height !== displayHeight) {
    canvas.width = displayWidth;
    canvas.height = displayHeight;
    // Canvas ensured minimum size
    return true;
  }
  return false;
}

/**
 * Safely destroys a Spline application instance.
 * Handles cases where the destroy method might not exist.
 * 
 * @param app - The Spline application instance
 */
export function safeDestroySplineApp(app: any): void {
  if (app && typeof app.destroy === 'function') {
    try {
      app.destroy();
    } catch (error) {
      // Error destroying Spline app
    }
  }
}

/**
 * Creates a resize observer for canvas elements to handle dynamic sizing.
 * 
 * @param canvas - The canvas element to observe
 * @param onResize - Callback function when resize occurs
 * @returns Cleanup function to disconnect the observer
 */
export function createCanvasResizeObserver(
  canvas: HTMLCanvasElement, 
  onResize: () => void
): () => void {
  const resizeObserver = new ResizeObserver((entries) => {
    for (const entry of entries) {
      if (entry.target === canvas) {
        onResize();
      }
    }
  });

  resizeObserver.observe(canvas);

  return () => {
    resizeObserver.disconnect();
  };
}

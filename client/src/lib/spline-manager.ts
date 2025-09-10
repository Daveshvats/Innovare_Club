/**
 * Spline Manager - Centralized management of Spline runtime and applications
 * Prevents multiple runtime loads and manages memory efficiently
 */

interface SplineApp {
  app: any;
  canvas: HTMLCanvasElement;
  sceneUrl: string;
  isActive: boolean;
}

class SplineManager {
  private static instance: SplineManager;
  private runtime: any = null;
  private apps: Map<string, SplineApp> = new Map();
  private loadingPromise: Promise<any> | null = null;
  private maxApps = 0; // Disable Spline apps entirely for maximum memory efficiency
  private cleanupInterval: NodeJS.Timeout | null = null;
  private memoryCheckInterval: NodeJS.Timeout | null = null;
  private currentPage: string = '';

  private constructor() {
    this.startCleanupInterval();
    this.startMemoryMonitoring();
  }

  static getInstance(): SplineManager {
    if (!SplineManager.instance) {
      SplineManager.instance = new SplineManager();
    }
    return SplineManager.instance;
  }

  /**
   * Load Spline runtime (only once)
   */
  async loadRuntime(): Promise<any> {
    if (this.runtime) {
      return this.runtime;
    }

    if (this.loadingPromise) {
      return this.loadingPromise;
    }

    this.loadingPromise = this.loadRuntimeFromCDN();
    this.runtime = await this.loadingPromise;
    this.loadingPromise = null;
    
    return this.runtime;
  }

  private async loadRuntimeFromCDN(): Promise<any> {
    try {
      const mod = await import('https://unpkg.com/@splinetool/runtime@1.10.51/build/runtime.js');
      return mod;
    } catch (error) {
      // Failed to load Spline runtime
      throw error;
    }
  }

  /**
   * Create a new Spline application
   */
  async createApp(canvas: HTMLCanvasElement, sceneUrl: string, maxDpr: number = 1.75, pageName?: string): Promise<any> {
    const appId = this.generateAppId(canvas, sceneUrl);
    
    // Track page changes and cleanup apps from previous pages
    if (pageName && pageName !== this.currentPage) {
      // Page changed, cleaning up previous apps
      this.forceCleanup();
      this.currentPage = pageName;
    }
    
    // Check if app already exists
    if (this.apps.has(appId)) {
      const existingApp = this.apps.get(appId)!;
      if (existingApp.isActive) {
        return existingApp.app;
      }
    }

    // Force cleanup all apps if we're at the limit (aggressive memory management)
    if (this.apps.size >= this.maxApps) {
      // Max apps reached, force cleaning all apps
      this.forceCleanup();
    }

    // Load runtime if not already loaded
    const runtime = await this.loadRuntime();
    const { Application } = runtime;

    // Create new application
    const app = new Application(canvas);
    
    // Cap DPR for performance
    const desired = Math.min(window.devicePixelRatio || 1, maxDpr);
    try { 
      app.setPixelRatio?.(desired); 
    } catch (error) {
      // Failed to set pixel ratio
    }

    // Load scene
    await app.load(sceneUrl);

    // Store app reference
    this.apps.set(appId, {
      app,
      canvas,
      sceneUrl,
      isActive: true
    });

    // Created app
    
    return app;
  }

  /**
   * Destroy a Spline application
   */
  destroyApp(canvas: HTMLCanvasElement, sceneUrl: string): void {
    const appId = this.generateAppId(canvas, sceneUrl);
    const appData = this.apps.get(appId);
    
    if (appData) {
      try {
        if (appData.app && typeof appData.app.destroy === 'function') {
          appData.app.destroy();
        }
      } catch (error) {
        // Error destroying Spline app
      }
      
      this.apps.delete(appId);
      // Destroyed app
    }
  }

  /**
   * Pause all applications
   */
  pauseAllApps(): void {
    this.apps.forEach((appData) => {
      try {
        if (appData.app && typeof appData.app.pause === 'function') {
          appData.app.pause();
        }
      } catch (error) {
        // Error pausing Spline app
      }
    });
  }

  /**
   * Resume all applications
   */
  resumeAllApps(): void {
    this.apps.forEach((appData) => {
      try {
        if (appData.app && typeof appData.app.play === 'function') {
          appData.app.play();
        }
      } catch (error) {
        // Error resuming Spline app
      }
    });
  }

  /**
   * Get memory usage statistics
   */
  getMemoryStats(): { totalApps: number; activeApps: number; runtimeLoaded: boolean } {
    const activeApps = Array.from(this.apps.values()).filter(app => app.isActive).length;
    return {
      totalApps: this.apps.size,
      activeApps,
      runtimeLoaded: this.runtime !== null
    };
  }

  /**
   * Force cleanup of all apps and runtime
   */
  forceCleanup(): void {
    this.apps.forEach((appData) => {
      try {
        if (appData.app && typeof appData.app.destroy === 'function') {
          appData.app.destroy();
        }
      } catch (error) {
        // Error destroying Spline app during cleanup
      }
    });
    
    this.apps.clear();
    this.runtime = null;
    this.loadingPromise = null;
    
    // Force cleanup completed
  }

  private generateAppId(canvas: HTMLCanvasElement, sceneUrl: string): string {
    return `${canvas.id || 'canvas'}-${sceneUrl.split('/').pop()}`;
  }

  private cleanupInactiveApps(): void {
    const inactiveApps = Array.from(this.apps.entries()).filter(([_, appData]) => !appData.isActive);
    
    inactiveApps.forEach(([appId, appData]) => {
      try {
        if (appData.app && typeof appData.app.destroy === 'function') {
          appData.app.destroy();
        }
      } catch (error) {
        // Error destroying inactive Spline app
      }
      
      this.apps.delete(appId);
    });
    
    if (inactiveApps.length > 0) {
      // Cleaned up inactive apps
    }
  }

  private startCleanupInterval(): void {
    // Cleanup every 5 seconds for more aggressive memory management
    this.cleanupInterval = setInterval(() => {
      this.cleanupInactiveApps();
    }, 5000);
  }

  private startMemoryMonitoring(): void {
    // Check memory every 2 seconds and force cleanup if too high
    this.memoryCheckInterval = setInterval(() => {
      if ('memory' in performance) {
        const memory = (performance as any).memory;
        const usedMB = memory.usedJSHeapSize / 1024 / 1024;

        // If memory usage is above 50MB, force cleanup (more aggressive)
        if (usedMB > 50) {
          // High memory usage detected, forcing cleanup
          this.forceCleanup();
        }
      }
    }, 2000); // Check every 2 seconds instead of 5
  }

  destroy(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }
    if (this.memoryCheckInterval) {
      clearInterval(this.memoryCheckInterval);
    }
    this.forceCleanup();
  }
}

// Export singleton instance
export const splineManager = SplineManager.getInstance();

// Export types
export type { SplineApp };

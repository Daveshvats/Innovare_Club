/**
 * Cache Busting Utility
 * Provides utilities to handle cache invalidation and force fresh content loading
 */

// Cache busting version - increment this when you want to force cache refresh
export const CACHE_VERSION = '1.0.0';

/**
 * Add cache busting parameter to URLs
 */
export function addCacheBuster(url: string, version: string = CACHE_VERSION): string {
  const separator = url.includes('?') ? '&' : '?';
  return `${url}${separator}v=${version}&t=${Date.now()}`;
}

/**
 * Force reload the page with cache busting
 */
export function forceReload(): void {
  window.location.reload();
}

/**
 * Clear all caches and reload
 */
export async function clearCacheAndReload(): Promise<void> {
  try {
    // Clear service worker cache if available
    if ('serviceWorker' in navigator && 'caches' in window) {
      const cacheNames = await caches.keys();
      await Promise.all(
        cacheNames.map(cacheName => caches.delete(cacheName))
      );
    }
    
    // Clear localStorage and sessionStorage
    localStorage.clear();
    sessionStorage.clear();
    
    // Force reload
    forceReload();
  } catch (error) {
    console.warn('Failed to clear cache:', error);
    // Fallback to simple reload
    forceReload();
  }
}

/**
 * Check if cache needs to be refreshed based on version
 */
export function shouldRefreshCache(storedVersion: string): boolean {
  return storedVersion !== CACHE_VERSION;
}

/**
 * Store current cache version
 */
export function storeCacheVersion(version: string = CACHE_VERSION): void {
  localStorage.setItem('cache_version', version);
}

/**
 * Get stored cache version
 */
export function getStoredCacheVersion(): string | null {
  return localStorage.getItem('cache_version');
}

/**
 * Initialize cache version checking
 */
export function initializeCacheVersion(): void {
  const storedVersion = getStoredCacheVersion();
  
  if (!storedVersion) {
    // First time visit - just store the version
    storeCacheVersion();
  } else if (shouldRefreshCache(storedVersion)) {
    // Version mismatch - store new version but don't auto-reload
    console.log('Cache version updated, new version available');
    storeCacheVersion();
  }
}

/**
 * API request with cache busting
 */
export async function fetchWithCacheBuster(
  url: string, 
  options: RequestInit = {}
): Promise<Response> {
  const cacheBustedUrl = addCacheBuster(url);
  
  const requestOptions: RequestInit = {
    ...options,
    headers: {
      'Cache-Control': 'no-cache',
      'Pragma': 'no-cache',
      ...options.headers,
    },
  };
  
  return fetch(cacheBustedUrl, requestOptions);
}

/**
 * Check for updates and prompt user to refresh
 */
export function checkForUpdates(): void {
  const storedVersion = getStoredCacheVersion();
  
  if (storedVersion && shouldRefreshCache(storedVersion)) {
    // Only show prompt if user has been on the page for a while
    const timeOnPage = Date.now() - (window as any).pageLoadTime;
    if (timeOnPage > 30000) { // 30 seconds
      const shouldRefresh = confirm(
        'A new version is available. Would you like to refresh the page to get the latest updates?'
      );
      
      if (shouldRefresh) {
        clearCacheAndReload();
      }
    }
  }
}

/**
 * Auto-check for updates every 5 minutes
 */
export function startUpdateChecker(intervalMs: number = 5 * 60 * 1000): void {
  // Disable automatic update checking to prevent reload loops
  // Users can manually refresh if needed
  console.log('Update checker disabled to prevent reload loops');
}

/**
 * Memory Optimization Utilities
 * Processes event data to minimize string memory usage
 */

export interface OptimizedEvent {
  id: string;
  name: string;
  description: string;
  shortDescription: string;
  category: string;
  date?: string;
  time?: string;
  location: string;
  maxParticipants?: number;
  currentParticipants: number;
  featured: boolean;
  isActive: boolean;
  registrationType?: string;
  imageUrl: string;
}

export interface OptimizedTechEvent {
  id: string;
  name: string;
  description: string;
  shortDescription: string;
  category: string;
  date?: string;
  time?: string;
  location: string;
  maxParticipants?: number;
  currentParticipants: number;
  featured: boolean;
  isActive: boolean;
  registrationType?: string;
  imageUrl: string;
}

/**
 * Aggressively optimize event data to minimize memory usage
 * Truncates strings and removes heavy fields
 */
export function optimizeEventData(rawEvents: any[]): OptimizedEvent[] {
  return rawEvents.map(event => ({
    id: event.id || '',
    name: event.title && event.title.length > 20 ? event.title.substring(0, 20) + '...' : event.title || '',
    description: event.description && event.description.length > 60 ? event.description.substring(0, 60) + '...' : event.description || '',
    shortDescription: event.description && event.description.length > 40 ? event.description.substring(0, 40) + '...' : event.description || '',
    category: event.category || 'general',
    date: event.date,
    time: event.time?.substring(0, 8) || '',
    location: event.location && event.location.length > 15 ? event.location.substring(0, 15) + '...' : event.location || '',
    maxParticipants: event.maxParticipants,
    currentParticipants: event.currentParticipants || 0,
    featured: event.featured || false,
    isActive: event.isActive !== false,
    registrationType: event.registrationType,
    imageUrl: '/api/placeholder/400/300' // Single fallback image
  }));
}

/**
 * Aggressively optimize techfest event data to minimize memory usage
 * Truncates strings and removes heavy fields
 */
export function optimizeTechEventData(rawEvents: any[]): OptimizedTechEvent[] {
  return rawEvents.map(event => ({
    id: event.id || '',
    name: event.name && event.name.length > 20 ? event.name.substring(0, 20) + '...' : event.name || '',
    description: event.description && event.description.length > 60 ? event.description.substring(0, 60) + '...' : event.description || '',
    shortDescription: event.short_description && event.short_description.length > 40 ? event.short_description.substring(0, 40) + '...' : event.short_description || '',
    category: event.category || 'general',
    date: event.date,
    time: event.time?.substring(0, 8) || '',
    location: event.location && event.location.length > 15 ? event.location.substring(0, 15) + '...' : event.location || '',
    maxParticipants: event.team_max,
    currentParticipants: 0,
    featured: event.featured || false,
    isActive: event.is_active !== false,
    registrationType: event.registrationType,
    imageUrl: '/api/placeholder/400/300' // Single fallback image
  }));
}

/**
 * Force garbage collection if available
 */
export function forceGarbageCollection(): void {
  if (window.gc) {
    (window as any).gc();
  }
}

/**
 * Get memory usage statistics
 */
export function getMemoryStats(): { used: number; total: number; limit: number } | null {
  if (performance && (performance as any).memory) {
    const memory = (performance as any).memory;
    return {
      used: Math.round(memory.usedJSHeapSize / 1024 / 1024),
      total: Math.round(memory.totalJSHeapSize / 1024 / 1024),
      limit: Math.round(memory.jsHeapSizeLimit / 1024 / 1024)
    };
  }
  return null;
}

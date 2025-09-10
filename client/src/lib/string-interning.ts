// String interning to reduce memory usage
class StringInterner {
  private cache = new Map<string, string>();
  private maxSize = 1000; // Limit cache size

  intern(str: string): string {
    if (!str || str.length === 0) return str;
    
    if (this.cache.has(str)) {
      return this.cache.get(str)!;
    }
    
    // If cache is full, clear half of it
    if (this.cache.size >= this.maxSize) {
      const entries = Array.from(this.cache.entries());
      this.cache.clear();
      // Keep only the most recent half
      entries.slice(-this.maxSize / 2).forEach(([key, value]) => {
        this.cache.set(key, value);
      });
    }
    
    this.cache.set(str, str);
    return str;
  }

  clear(): void {
    this.cache.clear();
  }

  size(): number {
    return this.cache.size;
  }
}

export const stringInterner = new StringInterner();

// Extend String prototype for easy use
declare global {
  interface String {
    intern(): string;
  }
}

String.prototype.intern = function() {
  return stringInterner.intern(this.toString());
};
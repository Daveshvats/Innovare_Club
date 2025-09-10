// Bundle analyzer to identify large dependencies
export function analyzeBundle() {
  if (process.env.NODE_ENV !== 'development') return;
  
  const modules = (window as any).__webpack_require__?.cache || {};
  const moduleSizes = Object.entries(modules).map(([name, module]: [string, any]) => ({
    name: name.split('!').pop()?.split('/').pop() || name,
    size: module.size || 0,
    loaded: module.loaded
  })).sort((a, b) => b.size - a.size);
  
  console.group('Bundle Analysis');
  console.table(moduleSizes.slice(0, 20)); // Top 20 largest modules
  console.groupEnd();
  
  return moduleSizes;
}
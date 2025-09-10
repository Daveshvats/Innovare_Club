import { useEffect, useState, useRef } from 'react';

interface MemoryLeakTest {
  initialMemory: number;
  currentMemory: number;
  memoryIncrease: number;
  stringCount: number;
  objectCount: number;
  functionCount: number;
  leakDetected: boolean;
}

export function useMemoryLeakTest() {
  const [testResults, setTestResults] = useState<MemoryLeakTest | null>(null);
  const initialMemoryRef = useRef<number | null>(null);
  const testIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const startTest = () => {
    if (initialMemoryRef.current !== null) return; // Test already running

    const initialMemory = (performance as any).memory?.usedJSHeapSize || 0;
    initialMemoryRef.current = initialMemory;

    testIntervalRef.current = setInterval(() => {
      const currentMemory = (performance as any).memory?.usedJSHeapSize || 0;
      const memoryIncrease = currentMemory - initialMemory;
      
      // Count objects in memory
      const stringCount = countStringsInMemory();
      const objectCount = countObjectsInMemory();
      const functionCount = countFunctionsInMemory();
      
      const leakDetected = memoryIncrease > 5 * 1024 * 1024; // 5MB threshold

      setTestResults({
        initialMemory,
        currentMemory,
        memoryIncrease,
        stringCount,
        objectCount,
        functionCount,
        leakDetected
      });
    }, 1000);
  };

  const stopTest = () => {
    if (testIntervalRef.current) {
      clearInterval(testIntervalRef.current);
      testIntervalRef.current = null;
    }
    initialMemoryRef.current = null;
    setTestResults(null);
  };

  const countStringsInMemory = () => {
    // This is a rough estimation - in real scenarios, you'd use more sophisticated profiling
    let count = 0;
    try {
      // Count strings in global scope
      for (const key in window) {
        if (typeof window[key] === 'string') count++;
      }
    } catch (e) {
      // Ignore errors
    }
    return count;
  };

  const countObjectsInMemory = () => {
    let count = 0;
    try {
      for (const key in window) {
        if (typeof window[key] === 'object' && window[key] !== null) count++;
      }
    } catch (e) {
      // Ignore errors
    }
    return count;
  };

  const countFunctionsInMemory = () => {
    let count = 0;
    try {
      for (const key in window) {
        if (typeof window[key] === 'function') count++;
      }
    } catch (e) {
      // Ignore errors
    }
    return count;
  };

  const forceGarbageCollection = () => {
    if (window.gc) {
      (window as any).gc();
    }
  };

  useEffect(() => {
    return () => {
      stopTest();
    };
  }, []);

  return {
    testResults,
    startTest,
    stopTest,
    forceGarbageCollection
  };
}
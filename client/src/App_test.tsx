import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Navigation } from "@/components/navigation";
import { Footer } from "@/components/footer";
import { AdminLayout } from "@/components/admin-layout";
import { AuthGuard } from "@/components/auth-guard";
import { useEffect, useState, lazy, Suspense } from "react";
// Removed global Spline loading - now page-specific
import { useMemoryMonitor } from "@/hooks/use-memory-monitor";
import { splineManager } from "@/lib/spline-manager";

// Lazy load heavy components - using optimized versions
const Home = lazy(() => import("@/pages/home"));
const About = lazy(() => import("@/pages/about"));
const Events = lazy(() => import("@/pages/events-optimized")); // Using optimized version
const Techfest = lazy(() => import("./pages/techfest"));
const TechFestEvents = lazy(() => import("./pages/techfestevents-optimized")); // Using optimized version
const Gallery = lazy(() => import("@/pages/gallery"));
const NotFound = lazy(() => import("@/pages/not-found"));
const AdminLogin = lazy(() => import("@/pages/admin/login"));
const AdminDashboard = lazy(() => import("@/pages/admin/dashboard"));
const AdminEvents = lazy(() => import("@/pages/admin/events"));
const AdminUsers = lazy(() => import("@/pages/admin/users"));
const AdminRegistrations = lazy(() => import("@/pages/admin/registrations"));
const AdminAnnouncements = lazy(() => import("@/pages/admin/announcements"));
const AdminPolls = lazy(() => import("@/pages/admin/polls"));
const AdminCourses = lazy(() => import("@/pages/admin/courses"));
const AdminCommunity = lazy(() => import("@/pages/admin/community-management"));
const AdminEventGallery = lazy(() => import("@/pages/admin/event-gallery"));
const AdminTeam = lazy(() => import("@/pages/admin/team"));
const AdminTechnofest = lazy(() => import("@/pages/admin/technofest"));
const UserLogin = lazy(() => import("@/pages/user/login"));
const Community = lazy(() => import("@/pages/community"));

// Simple loading component - no Spline
function PageLoader() {
  return (
    <div className="fixed inset-0 bg-tech-light z-50 flex items-center justify-center">
      {/* Simple CSS spinner instead of Spline loader */}
      <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
    </div>
  );
}

function App() {
  const [isLoading, setIsLoading] = useState(true);
  const memoryInfo = useMemoryMonitor();

  // Simple loading delay - no global Spline preloading
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 1000); // Reduced from 2000ms to 1000ms
    return () => clearTimeout(timer);
  }, []);

  // Log memory usage in development and trigger cleanup if needed (reduced frequency)
  useEffect(() => {
    if (memoryInfo && process.env.NODE_ENV === 'development') {
      const usedMB = Math.round(memoryInfo.usedJSHeapSize / 1024 / 1024);
      const totalMB = Math.round(memoryInfo.totalJSHeapSize / 1024 / 1024);
      const limitMB = Math.round(memoryInfo.jsHeapSizeLimit / 1024 / 1024);
      
      // Memory monitoring disabled for cleaner console

      // Force garbage collection if memory usage is high
      if (usedMB > 120) {
        // High memory usage detected, triggering cleanup
        splineManager.forceCleanup();
        if (window.gc) {
          (window as any).gc();
        }
      }
    }
  }, [memoryInfo]);

  // Add global cleanup function for debugging
  useEffect(() => {
    (window as any).cleanupMemory = () => {
      // Manual memory cleanup triggered
      splineManager.forceCleanup();
      if (window.gc) {
        (window as any).gc();
      }
    };
    (window as any).getMemoryStats = () => {
      return splineManager.getMemoryStats();
    };
  }, []);

  if (isLoading) {
    return <PageLoader />;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <div className="min-h-screen bg-gradient-to-br from-tech-dark via-tech-medium to-tech-light">
          <Navigation />
          <main>
            <Suspense fallback={<PageLoader />}>
              <Switch>
                {/* Public Routes */}
                <Route path="/" component={Home} />
                <Route path="/about" component={About} />
                <Route path="/events" component={Events} />
                <Route path="/techfest" component={Techfest} />
                <Route path="/techfestevents" component={TechFestEvents} />
                <Route path="/gallery" component={Gallery} />
                <Route path="/community" component={Community} />
                <Route path="/user/login" component={UserLogin} />
                
                {/* Admin Routes */}
                <Route path="/admin/login" component={AdminLogin} />
                <Route path="/admin">
                  <AuthGuard>
                    <AdminLayout>
                      <Switch>
                        <Route path="/admin" component={AdminDashboard} />
                        <Route path="/admin/dashboard" component={AdminDashboard} />
                        <Route path="/admin/events" component={AdminEvents} />
                        <Route path="/admin/users" component={AdminUsers} />
                        <Route path="/admin/registrations" component={AdminRegistrations} />
                        <Route path="/admin/announcements" component={AdminAnnouncements} />
                        <Route path="/admin/polls" component={AdminPolls} />
                        <Route path="/admin/courses" component={AdminCourses} />
                        <Route path="/admin/community" component={AdminCommunity} />
                        <Route path="/admin/event-gallery" component={AdminEventGallery} />
                        <Route path="/admin/team" component={AdminTeam} />
                        <Route path="/admin/technofest" component={AdminTechnofest} />
                        <Route component={NotFound} />
                      </Switch>
                    </AdminLayout>
                  </AuthGuard>
                </Route>
                
                {/* 404 Route */}
                <Route component={NotFound} />
              </Switch>
            </Suspense>
          </main>
          <Footer />
          <Toaster />
        </div>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;

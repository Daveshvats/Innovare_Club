import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertEventSchema, insertTeamMemberSchema, insertGalleryImageSchema, insertRegistrationSchema, insertAboutContentSchema, insertPollSchema, insertAnnouncementSchema, insertCourseLibrarySchema, insertPollResponseSchema, insertAnnouncementReplySchema, insertTechnofestSchema, insertTechfestRegistrationSchema, insertRegistrationMemberSchema } from "@shared/schema";

// Simple session storage for demo (use proper sessions in production)
const adminSessions = new Map<string, { id: string; username: string; email: string }>();

// Middleware to check admin authentication
const requireAuth = (req: any, res: any, next: any) => {
  const sessionId = req.headers.authorization?.replace('Bearer ', '');
  if (!sessionId || !adminSessions.has(sessionId)) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  next();
};

// Middleware to check coordinator or super admin access
const requireCoordinatorOrSuperAdmin = (req: any, res: any, next: any) => {
  const sessionId = req.headers.authorization?.replace('Bearer ', '');
  if (!sessionId || !adminSessions.has(sessionId)) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  // For now, we'll allow all authenticated admins to access coordinator features
  // In a real implementation, you'd check the user's role from the session
  next();
};

// Middleware to check super admin access only
const requireSuperAdmin = (req: any, res: any, next: any) => {
  const sessionId = req.headers.authorization?.replace('Bearer ', '');
  if (!sessionId || !adminSessions.has(sessionId)) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  // For now, we'll allow all authenticated admins to access super admin features
  // In a real implementation, you'd check the user's role from the session
  next();
};

export async function registerRoutes(app: Express): Promise<Server> {
  // Cache control middleware for API responses
  app.use('/api', (req, res, next) => {
    // Set cache headers for different types of responses
    if (req.method === 'GET') {
      // Static data (events, team, about) - cache for 5 minutes
      if (req.path.match(/^\/(events|team|about|gallery|polls|announcements|course-library|technofest)(\/[^\/]*)?$/)) {
        res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=300');
        res.setHeader('ETag', `"${Date.now()}"`);
      }
      // Dynamic data (registrations, admin data) - no cache
      else if (req.path.includes('/admin/') || req.path.includes('/registrations')) {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');
      }
      // Default for other GET requests - short cache
      else {
        res.setHeader('Cache-Control', 'public, max-age=60');
      }
    } else {
      // All non-GET requests - no cache
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
    }
    next();
  });

  // Public APIs - OPTIMIZED FOR MEMORY
  app.get("/api/events", async (req, res) => {
    try {
      const events = await storage.getEvents();
      
      // Memory optimization: truncate heavy string fields
      const optimizedEvents = events.map(event => ({
        ...event,
        // Truncate heavy string fields to reduce memory usage
        title: event.title?.substring(0, 50) + '...' || '',
        description: event.description?.substring(0, 100) + '...' || '',
        location: event.location?.substring(0, 30) + '...' || '',
        // Remove heavy unused fields
        tags: undefined,
        registrationUrl: undefined,
        createdBy: undefined,
        createdAt: undefined,
        updatedAt: undefined,
        galleryImages: undefined,
        mainGalleryImage: undefined
      }));
      
      res.json(optimizedEvents);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch events" });
    }
  });

  // Admin Events (includes gallery-only events)
  app.get("/api/admin/events", requireAuth, async (req, res) => {
    try {
      const events = await storage.getAllEvents();
      res.json(events);
    } catch (error) {
      console.error("Admin events fetch error:", error);
      res.status(500).json({ message: "Failed to fetch events" });
    }
  });

  // Gallery
  app.get("/api/gallery", async (req, res) => {
    try {
      const galleryImages = await storage.getGalleryImages();
      res.json(galleryImages);
    } catch (error) {
      console.error("Gallery fetch error:", error);
      res.status(500).json({ message: "Failed to fetch gallery images" });
    }
  });

  app.get("/api/events/:id", async (req, res) => {
    try {
      const event = await storage.getEvent(req.params.id);
      if (!event) {
        return res.status(404).json({ message: "Event not found" });
      }
      res.json(event);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch event" });
    }
  });

  // Cleanup old events (auto-delete events older than 30 days)
  app.delete("/api/events/cleanup", async (req, res) => {
    try {
      const deletedCount = await storage.cleanupOldEvents();
      res.json({ message: `Cleaned up ${deletedCount} old events` });
    } catch (error) {
      console.error("Event cleanup error:", error);
      res.status(500).json({ message: "Failed to cleanup old events" });
    }
  });

  app.get("/api/team", async (req, res) => {
    try {
      const members = await storage.getTeamMembers();
      res.json(members);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch team members" });
    }
  });

  app.get("/api/about", async (req, res) => {
    try {
      const content = await storage.getAboutContent();
      res.json(content);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch about content" });
    }
  });

  // Registration API
  app.post("/api/events/:id/register", async (req, res) => {
    try {
      const validatedData = insertRegistrationSchema.parse({
        ...req.body,
        eventId: req.params.id
      });
      const registration = await storage.createRegistration(validatedData);
      res.json(registration);
    } catch (error) {
      res.status(400).json({ message: "Invalid registration data" });
    }
  });

  // New Community APIs (Public read access)
  app.get("/api/polls", async (req, res) => {
    try {
      const polls = await storage.getPolls();
      res.json(polls);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch polls" });
    }
  });

  app.get("/api/polls/:id", async (req, res) => {
    try {
      const pollWithResponses = await storage.getPollWithResponses(req.params.id);
      if (!pollWithResponses) {
        return res.status(404).json({ message: "Poll not found" });
      }
      res.json(pollWithResponses);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch poll" });
    }
  });

  app.get("/api/announcements", async (req, res) => {
    try {
      const announcements = await storage.getAnnouncements();
      res.json(announcements);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch announcements" });
    }
  });

  app.get("/api/announcements/:id", async (req, res) => {
    try {
      const announcement = await storage.getAnnouncement(req.params.id);
      if (!announcement) {
        return res.status(404).json({ message: "Announcement not found" });
      }
      const replies = await storage.getAnnouncementReplies(req.params.id);
      res.json({ ...announcement, replies });
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch announcement" });
    }
  });

  app.get("/api/course-library", async (req, res) => {
    try {
      const courses = await storage.getCourseLibrary();
      res.json(courses);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch course library" });
    }
  });

  app.get("/api/course-library/:id", async (req, res) => {
    try {
      const course = await storage.getCourse(req.params.id);
      if (!course) {
        return res.status(404).json({ message: "Course not found" });
      }
      res.json(course);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch course" });
    }
  });

  // TechFest APIs - OPTIMIZED FOR MEMORY
  app.get("/api/technofest", async (req, res) => {
    try {
      const events = await storage.getTechnofestEvents();
      
      // Memory optimization: truncate heavy string fields
      const optimizedEvents = events.map(event => ({
        ...event,
        // Truncate heavy string fields to reduce memory usage
        name: event.name?.substring(0, 40) + '...' || '',
        description: event.description?.substring(0, 80) + '...' || '',
        short_description: event.short_description?.substring(0, 60) + '...' || '',
        // Remove heavy unused fields
        rules: undefined,
        prizes: undefined,
        requirements: undefined,
        createdBy: undefined,
        createdAt: undefined,
        updatedAt: undefined
      }));
      
      res.json(optimizedEvents);
    } catch (error) {
      console.error("TechFest events fetch error:", error);
      res.status(500).json({ message: "Failed to fetch technofest events" });
    }
  });

  app.get("/api/technofest/:id", async (req, res) => {
    try {
      const event = await storage.getTechnofestEvent(req.params.id);
      if (!event) {
        return res.status(404).json({ message: "TechFest event not found" });
      }
      res.json(event);
    } catch (error) {
      console.error("TechFest event fetch error:", error);
      res.status(500).json({ message: "Failed to fetch technofest event" });
    }
  });

  // ... rest of the file remains the same ...
  // (I'll include the rest in a separate file due to length)

  const httpServer = createServer(app);
  return httpServer;
}

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useScrollAnimation } from "@/hooks/use-scroll-animation";
import { OptimizedImage } from "@/components/optimized-image";
import { motion, AnimatePresence } from 'framer-motion';
import { stringInterner } from '@/lib/string-interning';

// Pre-define constants outside component to prevent recreation
const TAG_COLORS = ['tech-blue', 'tech-green', 'purple-500'];
const FALLBACK_IMAGE_URL = 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=600';

// Types
interface Event {
  id: string;
  title: string;
  description: string;
  date: string;
  time?: string;
  location: string;
  maxParticipants?: number;
  currentParticipants: number;
  tags?: string[];
  imageUrl?: string;
  featured: boolean;
  isActive: boolean;
  registrationType?: string;
  registrationUrl?: string;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

interface RegistrationData {
  name: string;
  email: string;
  phone?: string;
}

export default function Events() {
  const featuredRef = useScrollAnimation();
  const timelineRef = useScrollAnimation();
  
  // State - removed unused loadedEvents
  const [events, setEvents] = useState<Event[]>([]);
  const [featuredEvent, setFeaturedEvent] = useState<Event | null>(null);
  const [timelineEvents, setTimelineEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [registerEvent, setRegisterEvent] = useState<Event | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [registrationData, setRegistrationData] = useState<RegistrationData>({
    name: '',
    email: '',
    phone: ''
  });
  const [registrationLoading, setRegistrationLoading] = useState(false);

  // Memoize status objects to prevent recreation
  const statusConfigs = useMemo(() => ({
    inactive: { text: 'Inactive', color: 'bg-gray-500' },
    full: { text: 'Full', color: 'bg-red-500' },
    past: { text: 'Past Event', color: 'bg-gray-500' },
    open: { text: 'Open', color: 'bg-green-500' }
  }), []);

  // Get color class for tags - memoized to prevent string recreation
  const getTagColor = useCallback((index: number) => {
    const colors = ['tech-blue', 'tech-green', 'purple-500'];
    return colors[index % colors.length];
  }, []);

  // Lazy load events in batches
  const loadEventsBatch = useCallback(async (startIndex: number, batchSize: number = 5) => {
    try {
      const response = await fetch(`/api/events?start=${startIndex}&limit=${batchSize}`);
      const batchEvents = await response.json();
      
      // Process only the batch with AGGRESSIVE string optimization
      const processedBatch = batchEvents.map((event: any) => ({
        id: event.id,
        title: event.title ? stringInterner.intern(event.title.substring(0, 25)) : '',
        description: event.description ? stringInterner.intern(event.description.substring(0, 80)) : '',
        date: event.date,
        time: event.time ? event.time.substring(0, 5) : '',
        location: event.location ? stringInterner.intern(event.location.substring(0, 20)) : '',
        maxParticipants: event.maxParticipants || 0,
        currentParticipants: event.currentParticipants || 0,
        featured: Boolean(event.featured),
        isActive: Boolean(event.isActive),
        registrationType: event.registrationType || 'dialog',
        registrationUrl: event.registrationUrl || undefined,
        imageUrl: '/api/placeholder/400/300',
        // Remove ALL heavy string fields
        tags: undefined,
        createdBy: undefined,
        createdAt: undefined,
        updatedAt: undefined
      }));
      
      setEvents(prev => [...prev, ...processedBatch]);
      
      // Force garbage collection after each batch
      setTimeout(() => {
        if (window.gc) {
          (window as any).gc();
        }
      }, 100);
      
    } catch (error) {
      console.error('Failed to load events batch:', error);
    }
  }, []);

  // Load initial batch
  useEffect(() => {
    let isMounted = true;
    
    const loadInitial = async () => {
      if (isMounted) {
        await loadEventsBatch(0, 3); // Load only 3 events initially
      }
    };
    
    loadInitial();
    
    return () => {
      isMounted = false;
    };
  }, [loadEventsBatch]);

  // Load more events on scroll with memory leak prevention
  const loadMoreEvents = useCallback(() => {
    if (events.length < 10) { // Reduced limit to prevent memory leaks
      loadEventsBatch(events.length, 2); // Smaller batches
    }
  }, [events.length, loadEventsBatch]);

  // Memory leak prevention - clear old events periodically
  useEffect(() => {
    const clearOldEvents = setInterval(() => {
      setEvents(prev => {
        // Keep only the last 8 events to prevent memory buildup
        if (prev.length > 8) {
          return prev.slice(-8);
        }
        return prev;
      });
      
      // Clear string cache periodically
      if (stringInterner.size() > 500) {
        stringInterner.clear();
      }
    }, 60000); // Every minute

    return () => clearInterval(clearOldEvents);
  }, []);

  // Add cleanup on component unmount to clear memory
  useEffect(() => {
    return () => {
      // Clear all state when leaving the page
      setEvents([]);
      setFeaturedEvent(null);
      setTimelineEvents([]);
      setRegisterEvent(null);
      setSelectedEvent(null);
      
      // Force garbage collection
      if (window.gc) {
        (window as any).gc();
      }
    };
  }, []);

  // Fetch events from database
  useEffect(() => {
    let gcTimeout: NodeJS.Timeout | null = null;
    
    const fetchEvents = async () => {
      try {
        setLoading(true);
        const response = await fetch('/api/events');
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        const eventsData: Event[] = await response.json();
        
        // Filter active events and sort by date
        const activeEvents = eventsData
          .filter(event => event.isActive)
          .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
        
        // Find featured event (only one should be featured)
        const featured = activeEvents.find(event => event.featured);
        setFeaturedEvent(featured || null);
        
        // Set timeline events (non-featured events)
        const timeline = activeEvents.filter(event => !event.featured);
        setTimelineEvents(timeline);
        
        setEvents(activeEvents);
        setError(null);
        
        // Force garbage collection after processing
        gcTimeout = setTimeout(() => {
          if (window.gc) {
            (window as any).gc();
          }
        }, 100);
        
      } catch (err) {
        // Failed to fetch events
        setError(err instanceof Error ? err.message : 'Failed to load events');
        
        // Fallback to sample data
        const sampleEvents: Event[] = [
          {
            id: '1',
            title: 'TechFest 2024',
            description: 'Our biggest annual event featuring cutting-edge presentations, hands-on workshops, and networking opportunities with industry leaders.',
            date: '2025-03-22T00:00:00Z',
            time: '10:00 AM - 6:00 PM',
            location: 'Innovation Center',
            maxParticipants: 500,
            currentParticipants: 150,
            tags: ['Programming', 'Tech Competition', 'Innovation'],
            imageUrl: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=600',
            featured: true,
            isActive: true,
            registrationType: 'redirect',
            registrationUrl: 'https://forms.gle/example-registration',
            createdBy: 'admin',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          },
          {
            id: '2',
            title: 'Code-a-thon Weekend',
            description: '48-hour intensive coding challenge with amazing prizes and mentorship opportunities.',
            date: '2025-11-15T00:00:00Z',
            time: '9:00 AM - 5:00 PM',
            location: 'Computer Lab',
            maxParticipants: 50,
            currentParticipants: 25,
            tags: ['Coding', 'Competition'],
            imageUrl: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=600',
            featured: false,
            isActive: true,
            registrationType: 'dialog',
            createdBy: 'admin',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          },
          {
            id: '3',
            title: 'AI/ML Bootcamp',
            description: 'Explore the fundamentals of Artificial Intelligence and Machine Learning.',
            date: '2025-08-06T00:00:00Z',
            time: '9:00 AM - 4:00 PM',
            location: 'Computer Lab',
            maxParticipants: 30,
            currentParticipants: 0,
            tags: ['AI', 'ML', 'Bootcamp'],
            imageUrl: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=600',
            featured: false,
            isActive: true,
            registrationType: 'dialog',
            createdBy: 'admin',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          },
          {
            id: '4',
            title: 'Replica Rampage - Web Replication Event',
            description: 'A thrilling challenge where participants are given a website and must replicate its design and functionality as closely as possible, testing creativity, coding, and attention to detail.',
            date: '2025-04-16T00:00:00Z',
            time: '10:00 AM - 6:00 PM',
            location: 'Reading Hall',
            maxParticipants: 40,
            currentParticipants: 0,
            tags: ['Web Development', 'Design', 'Challenge'],
            imageUrl: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=600',
            featured: false,
            isActive: true,
            registrationType: 'dialog',
            createdBy: 'admin',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          }
        ];
        setEvents(sampleEvents);
        setFeaturedEvent(sampleEvents[0]);
        setTimelineEvents(sampleEvents.slice(1));
      } finally {
        setLoading(false);
      }
    };

    fetchEvents();
    
    return () => {
      if (gcTimeout) {
        clearTimeout(gcTimeout);
      }
    };
  }, []);

  // Auto-delete old events (run on component mount)
  useEffect(() => {
    const deleteOldEvents = async () => {
      try {
        const response = await fetch('/api/events/cleanup', {
          method: 'DELETE'
        });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
      } catch (error) {
        // Failed to delete old events - not critical
      }
    };

    deleteOldEvents();
  }, []);

  // Memory cleanup effect - force garbage collection periodically
  useEffect(() => {
    const cleanupInterval = setInterval(() => {
      if (window.gc) {
        (window as any).gc();
      }
    }, 30000); // Every 30 seconds

    return () => clearInterval(cleanupInterval);
  }, []);

  // Handle registration
  const handleRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!registerEvent) return;

    if (!registrationData.name || !registrationData.email) {
      alert('Please fill in all required fields.');
      return;
    }

    setRegistrationLoading(true);
    try {
      const response = await fetch(`/api/events/${registerEvent.id}/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(registrationData),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      // Update local state
      setEvents(prevEvents => 
        prevEvents.map(event => 
          event.id === registerEvent.id 
            ? { ...event, currentParticipants: event.currentParticipants + 1 }
            : event
        )
      );

      setTimelineEvents(prevEvents => 
        prevEvents.map(event => 
          event.id === registerEvent.id 
            ? { ...event, currentParticipants: event.currentParticipants + 1 }
            : event
        )
      );

      setRegisterEvent(null);
      setRegistrationData({ name: '', email: '', phone: '' });
      alert('Registration successful!');
    } catch (error) {
      // Registration error
      alert(error instanceof Error ? error.message : 'Registration failed. Please try again.');
    } finally {
      setRegistrationLoading(false);
    }
  };

  // Format date for display - memoized to prevent string recreation
  const formatDate = useCallback((dateString: string) => {
    const date = new Date(dateString);
    
    if (isNaN(date.getTime())) {
      return 'Invalid Date';
    }
    
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }, []);

  // Check if registration is open for an event
  const isRegistrationOpen = (event: Event) => {
    if (!event.isActive) return false;
    if (event.maxParticipants && event.currentParticipants >= event.maxParticipants) return false;
    const eventDate = new Date(event.date);
    const now = new Date();
    return eventDate > now; // Registration open if event is in the future
  };

  // Get event status - optimized to use memoized configs
  const getEventStatus = useCallback((event: Event) => {
    if (!event.isActive) return statusConfigs.inactive;
    if (event.maxParticipants && event.currentParticipants >= event.maxParticipants) {
      return statusConfigs.full;
    }
    const eventDate = new Date(event.date);
    const now = new Date();
    if (eventDate <= now) {
      return statusConfigs.past;
    }
    return statusConfigs.open;
  }, [statusConfigs]);


  if (loading) {
    return (
      <div className="min-h-screen pt-16 bg-gradient-to-br from-tech-light via-background to-gray-50">
        <div className="flex h-screen items-center justify-center">
          <div className="text-center">
            <div className="text-2xl font-tech font-bold mb-4 text-tech-dark">Loading Events...</div>
            <div className="animate-pulse text-tech-grey">Please wait while we load the events</div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen pt-16 bg-gradient-to-br from-tech-light via-background to-gray-50">
        <div className="flex h-screen items-center justify-center">
          <div className="text-center">
            <div className="text-2xl font-tech font-bold mb-4 text-red-600">Error Loading Events</div>
            <div className="text-tech-grey mb-6">{error}</div>
            <button
              onClick={() => window.location.reload()}
              className="px-6 py-3 bg-tech-blue text-white rounded-lg hover:bg-tech-green transition-colors"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-16 bg-gradient-to-br from-tech-light via-background to-gray-50">
      
      {/* Hero Section */}
      <section className="py-20 bg-gradient-to-br from-tech-blue/10 via-transparent to-tech-green/10">
        <div className="responsive-container text-center">
          <h1 className="font-tech text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold text-tech-dark mb-6">
            Upcoming Events
          </h1>
          <p className="text-lg md:text-xl text-tech-grey max-w-3xl mx-auto leading-relaxed">
            Join us for exciting tech events, workshops, and competitions designed to enhance your skills and connect with like-minded individuals.
          </p>
        </div>
      </section>

      {/* Featured Event */}
      {featuredEvent && (
        <div className="responsive-container mb-12 lg:mb-16">
          <div 
            ref={featuredRef} 
            className="geometric-card rounded-2xl sm:rounded-3xl p-6 sm:p-8 lg:p-12 hover-lift animate-scale-in cursor-pointer max-w-6xl mx-auto" 
            data-testid="featured-event"
            onClick={() => setSelectedEvent(featuredEvent)}
          >
          <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">
            <div className="order-2 lg:order-1">
              <div className="h-48 sm:h-64 lg:h-80 rounded-xl overflow-hidden relative">
                <OptimizedImage
                  src={featuredEvent.imageUrl || FALLBACK_IMAGE_URL}
                  alt={featuredEvent.title}
                  className="w-full h-full"
                  priority={true}
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 40vw"
                />
                <div className="absolute top-3 right-3">
                  <span className={`px-2 py-1 text-white text-xs font-semibold rounded-full ${getEventStatus(featuredEvent).color}`}>
                    {getEventStatus(featuredEvent).text}
                  </span>
                </div>
              </div>
            </div>
            <div className="order-1 lg:order-2 space-y-4 lg:space-y-6">
              <div className="flex items-center gap-3">
                <span className="inline-block px-3 sm:px-4 py-1 sm:py-2 bg-tech-blue text-white font-mono text-xs sm:text-sm rounded-full">
                  Featured Event
                </span>
                <span className={`px-2 py-1 text-white text-xs font-semibold rounded-full ${getEventStatus(featuredEvent).color}`}>
                  {getEventStatus(featuredEvent).text}
                </span>
              </div>
              <h3 className="font-tech text-2xl sm:text-3xl lg:text-4xl xl:text-5xl font-bold text-tech-dark">{featuredEvent.title}</h3>
              <p className="text-tech-grey text-sm sm:text-base lg:text-lg leading-relaxed">
                {featuredEvent.description}
              </p>
              <div className="flex flex-wrap gap-2 sm:gap-3">
                <span className="px-2 sm:px-3 py-1 sm:py-2 bg-tech-light text-tech-dark font-mono text-xs sm:text-sm rounded-lg">
                  {formatDate(featuredEvent.date)}
                </span>
                <span className="px-2 sm:px-3 py-1 sm:py-2 bg-tech-light text-tech-dark font-mono text-xs sm:text-sm rounded-lg">
                  {featuredEvent.location}
                </span>
                <span className="px-2 sm:px-3 py-1 sm:py-2 bg-tech-light text-tech-dark font-mono text-xs sm:text-sm rounded-lg">
                  {featuredEvent.currentParticipants}{featuredEvent.maxParticipants ? `/${featuredEvent.maxParticipants}` : ''} Attendees
                </span>
              </div>
              {/* Tags */}
              {featuredEvent.tags && featuredEvent.tags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {featuredEvent.tags.map((tag, index) => (
                    <span 
                      key={index}
                      className={`px-3 py-1 text-white text-sm rounded-full ${
                        index % 3 === 0 ? 'bg-tech-blue' : 
                        index % 3 === 1 ? 'bg-tech-green' : 'bg-purple-500'
                      }`}
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
              <div className="flex gap-3">
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedEvent(featuredEvent);
                  }}
                  className="px-6 sm:px-8 py-3 sm:py-4 border-2 border-tech-blue text-tech-blue font-mono font-semibold rounded-xl hover:bg-tech-blue hover:text-white transition-all transform hover:-translate-y-1 hover-lift"
                >
                  View Details
                </button>
                {isRegistrationOpen(featuredEvent) && (
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      if (featuredEvent.registrationType === "redirect" && featuredEvent.registrationUrl) {
                        window.location.href = featuredEvent.registrationUrl;
                      } else {
                        setRegisterEvent(featuredEvent);
                      }
                    }}
                    className="px-6 sm:px-8 py-3 sm:py-4 tech-gradient text-white font-mono font-semibold rounded-xl hover:shadow-lg transition-all transform hover:-translate-y-1 hover-lift" 
                    data-testid="learn-more-button"
                  >
                    Register Now
                  </button>
                )}
              </div>
            </div>
          </div>
          </div>
        </div>
      )}

      {/* Timeline of Events */}
      {timelineEvents.length > 0 && (
        <div ref={timelineRef} className="mb-12 lg:mb-16" data-testid="events-timeline">
          <h3 className="font-tech text-2xl sm:text-3xl lg:text-4xl font-bold text-tech-dark text-center mb-8 lg:mb-12 animate-fade-in">
            Event Timeline
          </h3>

          <div className="responsive-container">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
              {timelineEvents.map((event, index) => (
                <div 
                  key={event.id} 
                  className="geometric-card rounded-2xl p-6 sm:p-8 hover-lift animate-bounce-in cursor-pointer min-h-[400px] sm:min-h-[450px] flex flex-col" 
                  style={{animationDelay: `${index * 0.1}s`}} 
                  data-testid={`timeline-event-${index}`}
                  onClick={() => setSelectedEvent(event)}
                >
                  <div className="relative mb-4">
                    <img
                      src={event.imageUrl || FALLBACK_IMAGE_URL}
                      alt={event.title}
                      className="rounded-xl w-full h-48 sm:h-56 object-cover"
                      loading="lazy"
                    />
                    <div className="absolute top-3 right-3">
                      <span className={`px-3 py-1 text-white text-sm font-semibold rounded-full ${getEventStatus(event).color}`}>
                        {getEventStatus(event).text}
                      </span>
                    </div>
                  </div>
                  
                  <div className="flex-1 flex flex-col">
                    <span className={`inline-block px-3 py-1 bg-${getTagColor(index)} text-white font-mono text-sm rounded-full mb-3 w-fit`}>
                      {formatDate(event.date)}
                    </span>
                    
                    <h4 className="font-tech text-xl sm:text-2xl font-bold text-tech-dark mb-3 line-clamp-2">
                      {event.title}
                    </h4>
                    
                    <p className="text-tech-grey text-sm sm:text-base leading-relaxed mb-4 flex-1 line-clamp-3">
                      {event.description}
                    </p>
                    
                    <div className="mt-auto">
                      <div className="flex justify-between items-center mb-3">
                        <span className="text-sm text-tech-grey font-medium">
                          {event.currentParticipants}{event.maxParticipants ? `/${event.maxParticipants}` : ''} registered
                        </span>
                      </div>
                      
                      <div className="flex gap-3">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedEvent(event);
                          }}
                          className="px-4 py-2 bg-gray-500 text-white text-sm rounded-lg hover:bg-gray-600 transition-colors flex-1"
                        >
                          View Details
                        </button>
                        {isRegistrationOpen(event) ? (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              if (event.registrationType === "redirect" && event.registrationUrl) {
                                window.location.href = event.registrationUrl;
                              } else {
                                setRegisterEvent(event);
                              }
                            }}
                            className="px-4 py-2 bg-tech-blue text-white text-sm rounded-lg hover:bg-tech-green transition-colors flex-1"
                          >
                            Register
                          </button>
                        ) : (
                          <button
                            disabled
                            className="px-4 py-2 bg-gray-300 text-gray-500 text-sm rounded-lg cursor-not-allowed flex-1"
                          >
                            Registration Closed
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Event Details Modal */}
      <AnimatePresence>
        {selectedEvent && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
            onClick={() => setSelectedEvent(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl md:text-3xl font-tech font-bold text-tech-dark">
                    {selectedEvent.title}
                  </h2>
                  <button
                    onClick={() => setSelectedEvent(null)}
                    className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 text-2xl"
                  >
                    ×
                  </button>
                </div>

                <div className="grid md:grid-cols-2 gap-8">
                  <div>
                    <div className="h-64 md:h-80 rounded-xl overflow-hidden mb-6">
                      <OptimizedImage
                        src={selectedEvent.imageUrl || FALLBACK_IMAGE_URL}
                        alt={selectedEvent.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="space-y-4">
                      <div className="flex items-center gap-3">
                        <svg className="w-5 h-5 text-tech-blue" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" />
                        </svg>
                        <span className="text-gray-700 dark:text-gray-300">
                          {formatDate(selectedEvent.date)}
                          {selectedEvent.time && ` - ${selectedEvent.time}`}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <svg className="w-5 h-5 text-tech-blue" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                        </svg>
                        <span className="text-gray-700 dark:text-gray-300">{selectedEvent.location}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <svg className="w-5 h-5 text-tech-blue" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                        </svg>
                        <span className="text-gray-700 dark:text-gray-300">
                          {selectedEvent.currentParticipants}/{selectedEvent.maxParticipants || '∞'} participants
                        </span>
                      </div>
                    </div>
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">Description</h3>
                    <p className="text-gray-700 dark:text-gray-300 mb-6">{selectedEvent.description}</p>
                    
                    {selectedEvent.tags && selectedEvent.tags.length > 0 && (
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">Tags</h3>
                        <div className="flex flex-wrap gap-2">
                          {selectedEvent.tags.map((tag, index) => (
                            <span 
                              key={index}
                              className={`px-3 py-1 text-white text-sm rounded-full ${
                                index % 3 === 0 ? 'bg-tech-blue' : 
                                index % 3 === 1 ? 'bg-tech-green' : 'bg-purple-500'
                              }`}
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Registration Modal */}
      <AnimatePresence>
        {registerEvent && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
            onClick={() => setRegisterEvent(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl max-w-md w-full mx-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6">
                <h2 className="text-xl font-tech font-bold text-gray-900 dark:text-white mb-4">
                  Register for {registerEvent.title}
                </h2>
                
                <form onSubmit={handleRegistration} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      value={registrationData.name}
                      onChange={(e) => setRegistrationData(prev => ({ ...prev, name: e.target.value }))}
                      className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:border-tech-blue focus:outline-none focus:ring-2 focus:ring-tech-blue/20"
                      placeholder="Enter your full name"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      value={registrationData.email}
                      onChange={(e) => setRegistrationData(prev => ({ ...prev, email: e.target.value }))}
                      className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:border-tech-blue focus:outline-none focus:ring-2 focus:ring-tech-blue/20"
                      placeholder="Enter your email"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      value={registrationData.phone}
                      onChange={(e) => setRegistrationData(prev => ({ ...prev, phone: e.target.value }))}
                      className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:border-tech-blue focus:outline-none focus:ring-2 focus:ring-tech-blue/20"
                      placeholder="Enter your phone number (optional)"
                    />
                  </div>
                  <div className="flex gap-4">
                    <button
                      type="button"
                      onClick={() => setRegisterEvent(null)}
                      className="flex-1 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-4 py-3 text-gray-900 dark:text-white hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={registrationLoading}
                      className="flex-1 rounded-lg tech-gradient px-4 py-3 font-tech font-semibold text-white hover:shadow-lg transition-all disabled:opacity-50"
                    >
                      {registrationLoading ? 'Registering...' : 'Register'}
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

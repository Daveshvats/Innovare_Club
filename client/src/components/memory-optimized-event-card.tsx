import React, { memo } from 'react';

interface OptimizedEventCardProps {
  event: {
    id: string;
    title: string;
    description: string;
    date: string;
    location: string;
    currentParticipants: number;
    maxParticipants?: number;
  };
  onView: (event: any) => void;
  onRegister: (event: any) => void;
}

// Memoized component to prevent unnecessary re-renders
export const MemoryOptimizedEventCard = memo<OptimizedEventCardProps>(({ 
  event, 
  onView, 
  onRegister 
}) => {
  return (
    <div className="geometric-card rounded-2xl p-4 sm:p-6 hover-lift animate-bounce-in cursor-pointer">
      <div className="relative">
        <img
          src="/api/placeholder/400/300"
          alt={event.title}
          className="rounded-xl w-full h-36 sm:h-48 object-cover mb-3 sm:mb-4"
          loading="lazy"
        />
      </div>
      <span className="inline-block px-2 sm:px-3 py-1 bg-tech-blue text-white font-mono text-xs sm:text-sm rounded-full mb-2">
        {new Date(event.date).toLocaleDateString()}
      </span>
      <h4 className="font-tech text-lg sm:text-xl font-bold text-tech-dark mb-2">
        {event.title}
      </h4>
      <p className="text-tech-grey text-xs sm:text-sm leading-relaxed mb-3">
        {event.description}
      </p>
      <div className="flex justify-between items-center">
        <span className="text-xs text-tech-grey">
          {event.currentParticipants}{event.maxParticipants ? `/${event.maxParticipants}` : ''} registered
        </span>
        <div className="flex gap-2">
          <button
            onClick={() => onView(event)}
            className="px-2 py-1 bg-gray-500 text-white text-xs rounded-lg hover:bg-gray-600 transition-colors"
          >
            View
          </button>
          <button
            onClick={() => onRegister(event)}
            className="px-2 py-1 bg-tech-blue text-white text-xs rounded-lg hover:bg-tech-green transition-colors"
          >
            Register
          </button>
        </div>
      </div>
    </div>
  );
});

MemoryOptimizedEventCard.displayName = 'MemoryOptimizedEventCard';
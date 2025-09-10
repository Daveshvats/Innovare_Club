import { memo } from 'react';

interface NavbarRobotProps {
  className?: string;
}

export const NavbarRobot = memo(function NavbarRobot({ className = "" }: NavbarRobotProps) {
  return (
    <div className={`relative overflow-hidden rounded-lg flex items-center justify-center ${className}`}>
      {/* Navbar Robot Video - Optimized for smooth playback and memory efficiency */}
      <video
        src="/navbar.webm"
        autoPlay
        loop
        muted
        playsInline
        disablePictureInPicture
        controlsList="nodownload nofullscreen noremoteplayback"
        className="w-16 h-16 object-cover rounded-lg"
        style={{
          width: '64px',
          height: '64px',
          objectFit: 'cover',
          display: 'block',
          // Prevent layout shifts and jitter
          transform: 'translateZ(0)', // Force hardware acceleration
          backfaceVisibility: 'hidden', // Prevent flickering
          willChange: 'transform', // Optimize for animations
          // Additional optimizations
          filter: 'none', // Disable any CSS filters that might cause re-renders
        }}
        onLoadedData={() => {
          // Force garbage collection if available
          if (window.gc) {
            setTimeout(() => (window as any).gc(), 100);
          }
        }}
      />
    </div>
  );
});
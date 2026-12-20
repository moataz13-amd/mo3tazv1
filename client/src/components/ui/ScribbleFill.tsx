import { memo } from 'react';

interface ScribbleFillProps {
  className?: string;
}

const ScribbleFill = memo(function ScribbleFill({ className = '' }: ScribbleFillProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 200 100"
      preserveAspectRatio="none"
      className={`scribble-svg ${className}`.trim()}
    >
      <path
        pathLength={100}
        className="scribble-svg-seal"
        d="M 265,50 L -65,50"
      />
      <path
        pathLength={100}
        className="scribble-svg-trail"
        d="M 245,18 C 215,18 202,82 172,82 C 142,82 134,18 104,18 C 74,18 66,82 36,82 C 6,82 -6,18 -45,18"
      />
      <path
        pathLength={100}
        className="scribble-svg-snake"
        d="M 240,78 C 212,78 202,20 172,20 C 142,20 134,80 104,80 C 74,80 66,20 36,20 C 6,20 -6,80 -42,80"
      />
    </svg>
  );
});

export default ScribbleFill;

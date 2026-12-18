import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { carouselsAPI } from '../../lib/api';
import type { Carousel } from '../../types';
import './RadialCarousel.css';

const AUTOPLAY_INTERVAL_MS = 2600;
const IDLE_RESUME_MS = 3000;
const STACK_HOLD_MS = 350;

type FanStage = 'stacked' | 'spread';

export default memo(function InteractiveCarouselSection() {
  const { data: carousels } = useQuery({
    queryKey: ['carousels'],
    queryFn: () => carouselsAPI.getAll().then((r) => r.data as Carousel[]),
    staleTime: 60_000,
  });
  const images = carousels?.[0]?.images || [];
  const total = images.length;
  const reducedMotion = useReducedMotion();

  const [index, setIndex] = useState(0);
  const [dragCards, setDragCards] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [fanStage, setFanStage] = useState<FanStage>(() => (reducedMotion ? 'spread' : 'stacked'));
  const [viewport, setViewport] = useState(() => ({ width: window.innerWidth, height: window.innerHeight }));

  const stageRef = useRef<HTMLDivElement>(null);
  const hasTriggeredRevealRef = useRef(false);

  const pointerIdRef = useRef<number | null>(null);
  const dragStartXRef = useRef(0);
  const lastXRef = useRef(0);
  const lastTimeRef = useRef(0);
  const velocityRef = useRef(0);
  const totalMovedRef = useRef(0);
  const didDragRef = useRef(false);
  const wheelAccumRef = useRef(0);
  const lastInteractionRef = useRef(0);

  const markInteraction = useCallback(() => {
    lastInteractionRef.current = Date.now();
  }, []);

  useEffect(() => {
    const resize = () => setViewport({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);

  // Two-step reveal when scrolling to the section: stacked deck -> fan out into radial carousel.
  // Observes after `total > 0` so the ref is guaranteed to be mounted when async data resolves.
  useEffect(() => {
    if (reducedMotion) {
      setFanStage('spread');
      return;
    }
    if (total === 0 || hasTriggeredRevealRef.current) return;

    const stage = stageRef.current;
    if (!stage) return;

    let spreadTimer: ReturnType<typeof setTimeout> | null = null;

    const triggerReveal = () => {
      if (hasTriggeredRevealRef.current) return;
      hasTriggeredRevealRef.current = true;
      spreadTimer = setTimeout(() => {
        setFanStage('spread');
        lastInteractionRef.current = Date.now();
      }, STACK_HOLD_MS);
    };

    const rect = stage.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.7 && rect.bottom > window.innerHeight * 0.25) {
      triggerReveal();
      return () => {
        if (spreadTimer) clearTimeout(spreadTimer);
      };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          triggerReveal();
        }
      },
      { threshold: 0.35 }
    );

    observer.observe(stage);

    return () => {
      observer.disconnect();
      if (spreadTimer) clearTimeout(spreadTimer);
    };
  }, [total, reducedMotion]);

  // Auto-scroll when spread and nobody is scrolling/dragging
  useEffect(() => {
    if (total < 2 || reducedMotion || fanStage !== 'spread') return;
    const timer = setInterval(() => {
      const idleEnough = Date.now() - lastInteractionRef.current >= IDLE_RESUME_MS;
      if (
        document.visibilityState === 'visible' &&
        pointerIdRef.current === null &&
        idleEnough
      ) {
        setIndex((value) => value + 1);
      }
    }, AUTOPLAY_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [total, reducedMotion, fanStage]);

  const cardHeight = Math.min(480, viewport.height * 0.56, viewport.width < 640 ? viewport.width * 0.85 : 480);
  const cardWidth = cardHeight * 0.75;
  const stepPx = Math.max(1, cardWidth * 0.92);

  // Horizontal trackpad / Shift+Wheel scrolling
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || total < 2 || fanStage !== 'spread') return;

    const handleWheel = (e: WheelEvent) => {
      const horizontalDelta =
        Math.abs(e.deltaX) > Math.abs(e.deltaY)
          ? e.deltaX
          : e.shiftKey
            ? e.deltaY
            : 0;

      if (horizontalDelta === 0) return;

      e.preventDefault();
      markInteraction();
      wheelAccumRef.current += horizontalDelta;

      const threshold = 60;
      if (Math.abs(wheelAccumRef.current) >= threshold) {
        const steps = Math.trunc(wheelAccumRef.current / threshold);
        wheelAccumRef.current -= steps * threshold;
        setIndex((prev) => prev + steps);
      }
    };

    stage.addEventListener('wheel', handleWheel, { passive: false });
    return () => stage.removeEventListener('wheel', handleWheel);
  }, [total, fanStage, markInteraction]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (total < 2 || fanStage !== 'spread' || e.button > 0) return;
    pointerIdRef.current = e.pointerId;
    dragStartXRef.current = e.clientX;
    lastXRef.current = e.clientX;
    lastTimeRef.current = performance.now();
    velocityRef.current = 0;
    totalMovedRef.current = 0;
    didDragRef.current = false;
    setIsDragging(true);
    markInteraction();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;

    const now = performance.now();
    const dt = Math.max(1, now - lastTimeRef.current);
    const instantVelocity = (e.clientX - lastXRef.current) / dt;
    velocityRef.current = velocityRef.current * 0.6 + instantVelocity * 0.4;
    lastXRef.current = e.clientX;
    lastTimeRef.current = now;

    const dx = e.clientX - dragStartXRef.current;
    totalMovedRef.current = Math.max(totalMovedRef.current, Math.abs(dx));

    if (totalMovedRef.current > 6 && !didDragRef.current) {
      didDragRef.current = true;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture isn't supported
      }
    }

    let rawCards = dx / stepPx;
    if (Math.abs(rawCards) >= 1) {
      const wholeCards = Math.trunc(rawCards);
      dragStartXRef.current += wholeCards * stepPx;
      rawCards -= wholeCards;
      setIndex((prev) => prev - wholeCards);
    }

    setDragCards(rawCards);
    markInteraction();
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    pointerIdRef.current = null;

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }

    const projectedCards = dragCards + (velocityRef.current * 140) / stepPx;
    const snapShift = Math.round(projectedCards);
    if (snapShift !== 0) {
      setIndex((prev) => prev - snapShift);
    }

    setDragCards(0);
    setIsDragging(false);
    markInteraction();
  };

  if (!total) return null;

  const radius = total === 1 ? 0 : Math.ceil(viewport.width / (cardWidth * 0.86) / 2) + 2;
  const slots = Array.from({ length: radius * 2 + 1 }, (_, slot) => {
    const offset = slot - radius;
    const position = index + offset;
    return { offset, position, imageIndex: ((position % total) + total) % total };
  });

  return (
    <section
      className="radial-carousel"
      dir="ltr"
      aria-label="معرض التصميمات"
      aria-roledescription="carousel"
    >
      <div
        ref={stageRef}
        className={`radial-carousel-stage${isDragging ? ' is-dragging' : ''}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
      >
        {slots.map(({ offset, position, imageIndex }) => {
          const effectiveOffset = offset + dragCards;
          const absOffset = Math.abs(effectiveOffset);

          const animateProps =
            fanStage === 'stacked'
              ? {
                  x: offset * 8,
                  y: Math.min(absOffset * 6, 24),
                  rotate: offset * 2.2,
                  scale: Math.max(0.84, 1 - absOffset * 0.04),
                  opacity: absOffset <= 3 ? 1 : 0,
                }
              : {
                  x: effectiveOffset * stepPx,
                  y: Math.min(effectiveOffset * effectiveOffset * cardHeight * 0.035, cardHeight * 0.6),
                  rotate: effectiveOffset * 12,
                  scale: Math.max(0.95, 1 - absOffset * 0.05),
                  opacity: 1,
                };

          const transitionProps = reducedMotion
            ? { duration: 0 }
            : isDragging
              ? { type: 'tween' as const, duration: 0.04, ease: 'linear' as const }
              : fanStage === 'spread'
                ? { type: 'spring' as const, stiffness: 95, damping: 13, mass: 1.05 }
                : { type: 'spring' as const, stiffness: 180, damping: 22, mass: 0.9 };

          return (
            <motion.div
              key={position}
              className="radial-carousel-card"
              aria-hidden={offset !== 0}
              initial={false}
              onClick={() => {
                if (fanStage === 'spread' && !didDragRef.current && offset !== 0 && total > 1) {
                  markInteraction();
                  setIndex((prev) => prev + offset);
                }
              }}
              animate={animateProps}
              transition={transitionProps}
              style={{
                width: cardWidth,
                height: cardHeight,
                zIndex: Math.round(radius + 1 - absOffset),
              }}
            >
              <img src={images[imageIndex]} alt={`تصميم ${imageIndex + 1}`} draggable={false} decoding="async" />
            </motion.div>
          );
        })}
      </div>
    </section>
  );
});

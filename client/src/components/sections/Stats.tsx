import { memo, useRef } from 'react';
import { motion, useScroll, useTransform, useSpring } from 'framer-motion';
import { ClipboardCheck, Calendar, Users } from 'lucide-react';
import { useSettingsStore } from '../../store';
import ScribbleFill from '../ui/ScribbleFill';

interface StatItem {
  id: number;
  value: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  progressTarget: number;
}

const StatCard = memo(function StatCard({
  item,
  index,
  smoothProgress,
  circleRotation,
}: {
  item: StatItem;
  index: number;
  smoothProgress: any;
  circleRotation: any;
}) {
  const IconComponent = item.icon;
  const strokeDasharray = 263.8;

  const strokeDashoffset = useTransform(
    smoothProgress,
    [0.1, 0.6],
    [strokeDasharray, strokeDasharray - strokeDasharray * item.progressTarget]
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
      className={`stats-card stats-card-${index} w-full flex items-center justify-center group`}
    >
      <div
        className="stats-card-paper scribble-host relative w-full min-h-[300px] sm:min-h-[340px] flex flex-col items-center justify-center p-7 sm:p-8 text-center"
      >
        <ScribbleFill className="scribble-fill" />
        <div className="stats-card-icon relative w-20 h-20 sm:w-24 sm:h-24 flex items-center justify-center mb-5">
          <svg className="absolute inset-0 w-full h-full transform -rotate-90" viewBox="0 0 100 100">
            <circle
              cx="50"
              cy="50"
              r="42"
              stroke="rgba(8, 33, 39, 0.13)"
              strokeWidth="4"
              fill="transparent"
            />
            <motion.circle
              cx="50"
              cy="50"
              r="42"
              stroke="#082127"
              strokeWidth="4"
              fill="transparent"
              strokeDasharray={strokeDasharray}
              style={{
                strokeDashoffset: strokeDashoffset,
                rotate: circleRotation,
              }}
            />
          </svg>

          <div className="relative z-10 w-full h-full flex items-center justify-center text-[#082127]">
            <IconComponent className="w-8 h-8 sm:w-9 sm:h-9 text-[#082127]" />
          </div>
        </div>

        <div className="stats-card-value-wrap pb-1 px-4 mb-4 inline-block">
          <h3
            dir="ltr"
            className="text-5xl sm:text-6xl md:text-7xl font-extrabold text-[#082127] tracking-tight"
            style={{
              fontFamily: "'Milan Display', 'Sahara Bold', sans-serif",
              letterSpacing: '-0.02em',
            }}
          >
            {item.value}
          </h3>
        </div>

        <p
          className="text-base sm:text-lg font-black text-[#082127] leading-relaxed"
          style={{
            fontFamily: "'Sahara Bold', 'Milan Display', 'Inter', sans-serif",
          }}
        >
          {item.label}
        </p>
      </div>
    </motion.div>
  );
});

const Stats = memo(function Stats() {
  const containerRef = useRef<HTMLElement>(null);
  const settings = useSettingsStore((state) => state.settings);

  const stat1Val = settings?.stat1_value || '75';
  const stat1Lbl = settings?.stat1_label || 'تصميم محترفي';

  const stat2Val = settings?.stat2_value || '2';
  const stat2Lbl = settings?.stat2_label || 'سنوات خبرة';
  
  const stat3Val = settings?.stat3_value || '40';
  const stat3Lbl = settings?.stat3_label || 'عميل';

  const statsData: StatItem[] = [
    {
      id: 1,
      value: stat1Val.startsWith('+') ? stat1Val : `+${stat1Val}`,
      label: stat1Lbl,
      icon: ClipboardCheck,
      progressTarget: 0.85,
    },
    {
      id: 2,
      value: stat2Val.startsWith('+') ? stat2Val : `+${stat2Val}`,
      label: stat2Lbl,
      icon: Calendar,
      progressTarget: 0.65,
    },
    {
      id: 3,
      value: stat3Val.startsWith('+') ? stat3Val : `+${stat3Val}`,
      label: stat3Lbl,
      icon: Users,
      progressTarget: 0.90,
    },
  ];

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'end start'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    damping: 18,
    mass: 0.2,
    stiffness: 90,
  });

  const circleRotation = useTransform(smoothProgress, [0, 1], [0, 360]);

  return (
    <section
      id="stats"
      ref={containerRef}
      className="stats-section py-16 md:py-24 px-6 relative z-10 overflow-hidden"
      dir="rtl"
    >
      <div className="max-w-5xl mx-auto flex flex-col gap-12 relative z-10">
        {/* Section Heading */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.3 }}
          className="text-center"
        >
          <div className="section-heading-subtitle">
            أرقام وإنجازات
          </div>
          <h2 className="section-heading-title text-3xl sm:text-4xl md:text-5xl lg:text-6xl text-white">
            <span className="stats-heading-mark" aria-hidden="true">✳</span> أثر يُرى <span className="text-[#26EFFD]">ويُقاس</span>
          </h2>
        </motion.div>

        {/* Stats Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
          {statsData.map((item, index) => (
            <StatCard
              key={item.id}
              item={item}
              index={index}
              smoothProgress={smoothProgress}
              circleRotation={circleRotation}
            />
          ))}
        </div>
      </div>
      <style>{`
        .stats-section { --stats-ink: #082127; }
        .stats-heading-mark { display: inline-block; margin-inline-end: .12em; color: #ff6f91; font-size: .72em; transform: rotate(-12deg); }
        .stats-card { padding: 5px 7px 9px 5px; }
        .stats-card-paper { overflow: hidden; isolation: isolate; border: 3px solid var(--stats-ink); border-radius: 32px 24px 34px 26px; background: var(--stats-paper); box-shadow: 7px 7px 0 var(--stats-ink), 11px 11px 0 var(--stats-pop); transform: rotate(var(--stats-tilt)); transition: transform 300ms ease, box-shadow 300ms ease, border-radius 300ms ease; }
        .stats-card-paper::before { position: absolute; z-index: -1; top: -35px; left: -35px; width: 145px; height: 145px; border: 2px dashed #08212740; border-radius: 50%; content: ''; }
        .stats-card-paper::after { position: absolute; top: 14px; left: 24px; width: 64px; height: 19px; background: #ffffffa8; content: ''; transform: rotate(-8deg); }
        .stats-card-0 { --stats-paper: #26effd; --stats-pop: #ffb84d; --scribble-color: #ffb84d; --stats-tilt: -1deg; }
        .stats-card-1 { --stats-paper: #fff2c6; --stats-pop: #ff6f91; --scribble-color: #ff6f91; --stats-tilt: 1deg; }
        .stats-card-2 { --stats-paper: #b7f5cf; --stats-pop: #9278ff; --scribble-color: #9278ff; --stats-tilt: -1deg; }
        .stats-card:hover .stats-card-paper { border-radius: 24px 34px 26px 36px; box-shadow: 4px 4px 0 var(--stats-ink), 7px 7px 0 var(--stats-pop); transform: rotate(0deg) translateY(-5px); }
        .stats-card-icon { border: 2px solid var(--stats-ink); border-radius: 50%; background: #ffffff80; }
        .stats-card-icon svg circle { stroke-width: 3; }
        .stats-card-value-wrap { border-bottom: 3px solid var(--stats-ink); }
        @media (max-width: 767px) { .stats-card-paper { min-height: 260px; transform: none; } }
        @media (prefers-reduced-motion: reduce) { .stats-card-paper { transition: none; } }
      `}</style>
    </section>
  );
});

export default Stats;

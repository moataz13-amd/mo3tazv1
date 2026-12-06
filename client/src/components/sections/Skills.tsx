import { memo, useRef, useState } from 'react';
import { motion, useReducedMotion, useScroll, useSpring, useTransform, useMotionValueEvent } from 'framer-motion';

interface StepItem {
  id: string;
  number: string;
  title: string;
  description: string;
}

const processSteps: StepItem[] = [
  {
    id: 'step1',
    number: '01',
    title: 'اكتشاف الاحتياجات',
    description:
      'أبدأ بفهم أهداف المشروع والجمهور المستهدف وتحليل متطلبات العلامة التجارية لضمان بناء رؤية تصميمية واضحة ومناسبة.',
  },
  {
    id: 'step2',
    number: '02',
    title: 'التخطيط والإبداع',
    description:
      'تحويل الأفكار والرؤية إلى مفاهيم تصميمية مدروسة مع وضع الاتجاه البصري المناسب الذي يعكس هوية المشروع بشكل احترافي.',
  },
  {
    id: 'step3',
    number: '03',
    title: 'التصميم والتطوير',
    description:
      'تنفيذ التصاميم بأعلى معايير الجودة مع التركيز على التفاصيل البصرية وتجربة المستخدم لتحقيق أفضل النتائج الممكنة.',
  },
  {
    id: 'step4',
    number: '04',
    title: 'التسليم والمتابعة',
    description:
      'تسليم الملفات النهائية بجميع الصيغ المطلوبة مع تقديم الدعم اللازم لضمان تطبيق الهوية أو التصاميم بشكل صحيح وفعال.',
  },
];

// Equal vertical intervals and horizontal control points keep the tangents continuous.
const turns = [6, 27, 74, 26, 73, 94];
const levels = [0, 12.5, 37.5, 62.5, 87.5, 100];
const route = turns.slice(1).reduce((path, x, i) => {
  const third = (levels[i + 1] - levels[i]) / 3;
  return path + ' C' + turns[i] + ' ' + (levels[i] + third) + ' ' +
    x + ' ' + (levels[i + 1] - third) + ' ' + x + ' ' + levels[i + 1];
}, 'M6 0');

function markerX(y: number) {
  const i = Math.max(0, levels.slice(1).findIndex(end => y <= end));
  const t = (y - levels[i]) / (levels[i + 1] - levels[i]);
  return turns[i] + (turns[i + 1] - turns[i]) * t * t * (3 - 2 * t);
}
const assemble = {
  hidden: { opacity: 0 },
  shown: { opacity: 1, transition: { staggerChildren: 0.055 } },
};

const piece = {
  hidden: (side: number) => ({
    opacity: 0, x: side * 24, y: side ? 3 : 16, rotate: side * 5, scale: 0.9,
  }),
  shown: {
    opacity: 1, x: 0, y: 0, rotate: 0, scale: 1,
    transition: { type: 'spring' as const, stiffness: 240, damping: 22 },
  },
};

const Skills = memo(function Skills() {
  const reduce = useReducedMotion();
  const track = useRef<HTMLOListElement>(null);
  const { scrollYProgress } = useScroll({ target: track, offset: ['start 80%', 'end 80%'] });
  const spring = useSpring(scrollYProgress, { stiffness: 170, damping: 20, mass: 0.65 });
  const position = useTransform(reduce ? scrollYProgress : spring, v => Math.min(100, Math.max(0, v * 100)));
  const top = useTransform(position, v => v + '%');
  const left = useTransform(position, v => markerX(v) + '%');
  const clipPath = useTransform(position, v => 'inset(0 0 ' + (100 - v) + '% 0)');
  const stage = useTransform(position, value => Math.min(processSteps.length, Math.floor((value + 12.5) / 25)));
  const [reached, setReached] = useState(stage.get());
  useMotionValueEvent(stage, 'change', setReached);
  return (
    <section id="skills" dir="rtl" className="overflow-hidden bg-transparent px-4 py-20 text-[#d6fff4]">
      <div className="text-center">
        <div className="section-heading-subtitle">
          كيف نعمل
        </div>
        <h2 className="section-heading-title text-3xl sm:text-4xl md:text-5xl lg:text-6xl text-white">
          منهجية <span className="text-[#26EFFD]">العمل</span>
        </h2>
      </div>
      <ol ref={track} className="relative mx-auto mt-12 grid max-w-5xl auto-rows-fr">
        <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full" fill="none" strokeWidth="5">
          <path d={route} stroke="#24443f" vectorEffect="non-scaling-stroke"/>
          <motion.path d={route} stroke="#63ddc5" vectorEffect="non-scaling-stroke" style={{ clipPath }}/>
        </svg>
        <motion.span aria-hidden="true" className="pointer-events-none absolute z-10 size-4 rounded-full border-[3px] border-[#63ddc5] bg-white"
          style={{ left, top, x: '-50%', y: '-50%' }} />
        {processSteps.map((step, i) => {
          const [first, ...rest] = step.title.split(' ');
          return (
            <li key={step.id} className="relative grid min-h-[24rem] grid-rows-2 md:min-h-[22rem]">
              <motion.div
                initial={reduce ? false : 'hidden'}
                animate={reduce || reached > i ? 'shown' : 'hidden'}

                variants={reduce ? undefined : assemble}
                transition={{ duration: reduce ? 0 : .3 }}
                className={'relative row-start-2 flex w-[87%] flex-col justify-start pt-4 pb-3 md:w-[53%] ' + (i % 2 ? 'justify-self-start' : 'justify-self-end')}>
              <h3 className="font-heading flex items-center justify-center gap-2 text-center text-2xl font-black sm:text-4xl lg:text-5xl">
                <motion.span custom={1} variants={reduce ? undefined : piece}>{first}</motion.span>
                <motion.span className="shrink-0" custom={0} variants={reduce ? undefined : piece}><img src={'/process-' + step.id + '.webp'} alt="" width="448" height="448" loading="lazy" decoding="async"
                  className="w-14 shrink-0 -rotate-6 rounded-xl border-2 border-white object-cover sm:w-20" /></motion.span>
                <motion.span custom={-1} variants={reduce ? undefined : piece}>{rest.join(' ')}</motion.span>
              </h3>
              <motion.div custom={0} variants={reduce ? undefined : piece}><p className={'mx-auto mt-3 max-w-sm rotate-2 rounded-[2rem] px-5 py-3 text-sm leading-relaxed text-[#082127] ' + ['bg-[#ffeba9]', 'bg-[#cce5ff]', 'bg-[#fbcbdc]', 'bg-[#c7f4dd]'][i]}>
                {step.description}
              </p></motion.div>
            </motion.div></li>
          );
        })}
      </ol>
    </section>
  );
});
export default Skills;





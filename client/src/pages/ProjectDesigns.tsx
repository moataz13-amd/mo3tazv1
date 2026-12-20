import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';
import { projectsAPI } from '../lib/api';
import FloatingNav from '../components/navigation/FloatingNav';
import Footer from '../components/sections/Footer';
import ScribbleFill from '../components/ui/ScribbleFill';
import '../components/sections/ProjectFolders.css';
import type { Project } from '../types';

const CATEGORY_LABELS: Record<Project['category'], string> = {
  branding: 'هوية بصرية',
  graphic: 'تصميم جرافيك',
  'ui-ux': 'واجهات المستخدم',
  mockup: 'موكاب وعرض بصري',
  web: 'تطوير الويب',
  other: 'مشروع إبداعي',
};

function getFallbackThemeIndex(id: string): number {
  let sum = 0;
  for (let i = 0; i < id.length; i++) sum += id.charCodeAt(i);
  return sum % 4;
}

export default function ProjectDesigns() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const navState = location.state as { project?: Project; themeIndex?: number } | null;
  const stateProject = navState?.project;
  const [project, setProject] = useState<Project | null>(stateProject || null);
  const [loading, setLoading] = useState(!stateProject);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    if (!id) return;
    if (stateProject) {
      setProject(stateProject);
      setLoading(false);
      return;
    }
    setLoading(true);
    projectsAPI
      .getById(id)
      .then((res) => {
        setProject(res.data as Project);
      })
      .catch(() => {
        navigate('/', { replace: true });
      })
      .finally(() => setLoading(false));
  }, [id, navigate, stateProject]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  const rawImages = project?.images || [];
  const images = sortOrder === 'desc' ? [...rawImages].reverse() : rawImages;
  const hasImages = images.length > 0;

  const themeIndex = useMemo(() => {
    if (typeof navState?.themeIndex === 'number') {
      return ((navState.themeIndex % 4) + 4) % 4;
    }
    return getFallbackThemeIndex(id || project?.id || '0');
  }, [navState?.themeIndex, id, project?.id]);

  const showPrevImage = useCallback(() => {
    if (!hasImages) return;
    setLightboxIndex((prev) =>
      prev === null ? 0 : (prev - 1 + images.length) % images.length
    );
  }, [hasImages, images.length]);

  const showNextImage = useCallback(() => {
    if (!hasImages) return;
    setLightboxIndex((prev) => (prev === null ? 0 : (prev + 1) % images.length));
  }, [hasImages, images.length]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      else if (e.key === 'ArrowLeft') showNextImage();
      else if (e.key === 'ArrowRight') showPrevImage();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxIndex, showNextImage, showPrevImage]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const deltaX = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(deltaX) < 50) return;
    if (deltaX < 0) showNextImage();
    else showPrevImage();
  };

  if (loading) {
    return (
      <div className="relative min-h-screen text-white bg-transparent flex flex-col" dir="rtl">
        <FloatingNav />
        <div className="flex-1 flex items-center justify-center">
          <div className="spinner" />
        </div>
      </div>
    );
  }

  if (!project) return null;

  const categoryLabel = CATEGORY_LABELS[project.category] || CATEGORY_LABELS.other;
  const descriptionText = project.long_description || project.description;
  const tags = Array.isArray(project.tech_stack)
    ? project.tech_stack.filter((t) => Boolean(t?.trim()))
    : [];

  return (
    <div className="relative min-h-screen text-white select-none bg-transparent flex flex-col" dir="rtl">
      <FloatingNav />

      <main className="relative z-20 flex-1 w-full pt-24 md:pt-32 pb-16 px-4 md:px-8 max-w-7xl mx-auto">
        {/* Top Navigation Row */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="flex flex-wrap items-center justify-between gap-4 mb-6"
        >
          <button
            type="button"
            onClick={() => navigate('/', { state: { scrollTo: 'portfolio' } })}
            className="project-detail-btn scribble-hover"
            style={{ fontFamily: "'Sahara Bold', 'Cairo', 'Inter', sans-serif" }}
          >
            <ScribbleFill />
            <ArrowRight size={16} />
            <span>رجوع للمشاريع</span>
          </button>

          {hasImages && (
            <div
              className="project-detail-sticker"
              style={{ fontFamily: "'Sahara Bold', 'Cairo', 'Inter', sans-serif" }}
            >
              <span>{images.length} تصميم</span>
              <span className="star" aria-hidden="true">✳</span>
            </div>
          )}
        </motion.div>

        {/* Project Folder Hero Card (Matches Category Folder Cards) */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className={`project-detail-hero project-folder-theme-${themeIndex} p-6 sm:p-10 md:p-12 mb-12`}
        >
          {/* Decorative watermark index & doodle matching folder cards */}
          <span
            aria-hidden="true"
            className="pointer-events-none select-none absolute -top-6 left-6 font-black leading-none text-[#082127]/10"
            style={{
              fontFamily: 'Georgia, serif',
              fontSize: 'clamp(96px, 16vw, 190px)',
              letterSpacing: '-0.08em',
            }}
          >
            {String(themeIndex + 1).padStart(2, '0')}
          </span>
          <span
            aria-hidden="true"
            className="pointer-events-none select-none hidden sm:block absolute bottom-4 left-8 text-[#ff3f68] leading-none"
            style={{
              fontSize: 'clamp(42px, 5vw, 66px)',
              textShadow: '2px 2px 0 #082127',
              transform: 'rotate(13deg)',
            }}
          >
            ✳
          </span>

          <div className="relative z-10 max-w-3xl mx-auto text-center">
            <div
              className="project-detail-sticker mb-5"
              style={{ fontFamily: "'Sahara Bold', 'Cairo', 'Inter', sans-serif" }}
            >
              <span>ملف أعمال · {categoryLabel}</span>
              <span className="star" aria-hidden="true">✳</span>
            </div>

            <h1
              className="font-heading text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-black text-[#082127] leading-[1.2] mb-4"
              style={{ textShadow: '2px 2px 0 rgba(255, 255, 255, 0.6)' }}
            >
              {project.title}
            </h1>

            {descriptionText && (
              <p className="text-[#082127]/85 max-w-2xl mx-auto text-sm sm:text-base md:text-lg font-bold leading-relaxed">
                {descriptionText}
              </p>
            )}

            {/* Tags & Studio Action Buttons */}
            {(tags.length > 0 || project.live_url || (hasImages && images.length > 1)) && (
              <div className="mt-7 pt-6 border-t border-dashed border-[#082127]/25 flex flex-col items-center gap-5">
                {tags.length > 0 && (
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    {tags.map((tag, idx) => (
                      <span
                        key={`${tag}-${idx}`}
                        className="project-detail-tag"
                        style={{ fontFamily: "'Sahara Bold', 'Cairo', 'Inter', sans-serif" }}
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-center gap-3">
                  {project.live_url && (
                    <a
                      href={project.live_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="project-detail-btn project-detail-btn-dark scribble-hover"
                      style={{ fontFamily: "'Sahara Bold', 'Cairo', 'Inter', sans-serif" }}
                    >
                      <ScribbleFill />
                      <span>معاينة المشروع</span>
                      <ExternalLink size={15} />
                    </a>
                  )}

                  {hasImages && images.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))
                      }
                      className="project-detail-btn scribble-hover"
                      style={{ fontFamily: "'Sahara Bold', 'Cairo', 'Inter', sans-serif" }}
                    >
                      <ScribbleFill />
                      <ArrowUpDown size={15} />
                      <span>{sortOrder === 'asc' ? 'الأقدم أولاً' : 'الأحدث أولاً'}</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </motion.section>

        {/* Designs Masonry Gallery (Matches Showcase / Folder Sheets Cards) */}
        {!hasImages ? (
          <div className="project-detail-hero project-folder-theme-1 text-center py-16 px-6">
            <p
              className="text-[#082127] text-base md:text-lg font-black"
              style={{ fontFamily: "'Sahara Bold', 'Cairo', sans-serif" }}
            >
              لا توجد تصميمات في هذا المشروع بعد
            </p>
          </div>
        ) : (
          <div className="columns-1 sm:columns-2 lg:columns-3 gap-6 md:gap-7 space-y-6 md:space-y-7 pb-4">
            {images.map((imgUrl, index) => (
              <motion.div
                key={`${imgUrl}-${index}`}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(index * 0.06, 0.36), duration: 0.4 }}
                onClick={() => setLightboxIndex(index)}
                className={`project-detail-card scribble-hover project-showcase-theme-${index % 4} break-inside-avoid`}
              >
                <ScribbleFill />
                <div className="project-detail-card-inner">
                  <span className="project-detail-card-tape" aria-hidden="true" />
                  <span className="project-detail-card-index">
                    {String(index + 1).padStart(2, '0')}
                  </span>

                  <img
                    src={imgUrl}
                    alt={`${project.title} - ${index + 1}`}
                    className="project-detail-card-img"
                    loading="lazy"
                    decoding="async"
                  />

                  <span
                    className="project-detail-card-cta"
                    style={{ fontFamily: "'Sahara Bold', 'Cairo', 'Inter', sans-serif" }}
                  >
                    عرض التصميم <span className="text-[#26effd] text-base leading-none">↗</span>
                  </span>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </main>

      <Footer />

      {/* Studio Lightbox */}
      <AnimatePresence>
        {lightboxIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxIndex(null)}
            className="fixed inset-0 bg-black/90 backdrop-blur-sm z-[60] flex items-center justify-center p-4"
          >
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              aria-label="إغلاق"
              className="absolute top-5 right-5 w-11 h-11 rounded-full border-2 border-[#082127] bg-[#fff2c6] hover:bg-[#26effd] text-[#082127] shadow-[3px_3px_0_#082127] flex items-center justify-center transition-transform hover:scale-105 cursor-pointer z-50"
            >
              <X size={20} />
            </button>

            {images.length > 1 && (
              <button
                type="button"
                aria-label="التصميم التالي"
                onClick={(e) => {
                  e.stopPropagation();
                  showNextImage();
                }}
                className="hidden md:flex absolute left-6 w-12 h-12 rounded-full border-2 border-[#082127] bg-[#26effd] hover:bg-[#fff] text-[#082127] shadow-[4px_4px_0_#082127] items-center justify-center transition-transform hover:scale-105 cursor-pointer z-50"
              >
                <ChevronLeft size={24} />
              </button>
            )}

            <div
              className="flex flex-col items-center gap-4"
              onClick={(e) => e.stopPropagation()}
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              style={{ touchAction: 'pan-y' }}
            >
              <motion.div
                key={images[lightboxIndex]}
                initial={{ scale: 0.96, opacity: 0.6 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.96, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className={`project-showcase-theme-${lightboxIndex % 4} max-w-[94vw] max-h-[86vh] p-2.5 rounded-[26px] border-[3px] border-[#082127] bg-[var(--showcase-pop)] shadow-[10px_10px_0_#082127,14px_14px_0_var(--showcase-pop)]`}
              >
                <div className="overflow-hidden rounded-[18px] border-2 border-[#082127] bg-[#082127]">
                  <img
                    src={images[lightboxIndex]}
                    alt={`${project.title} - ${lightboxIndex + 1}`}
                    className="max-w-full max-h-[80vh] object-contain select-none block"
                    decoding="async"
                    draggable={false}
                  />
                </div>
              </motion.div>
            </div>

            {images.length > 1 && (
              <button
                type="button"
                aria-label="التصميم السابق"
                onClick={(e) => {
                  e.stopPropagation();
                  showPrevImage();
                }}
                className="hidden md:flex absolute right-6 w-12 h-12 rounded-full border-2 border-[#082127] bg-[#26effd] hover:bg-[#fff] text-[#082127] shadow-[4px_4px_0_#082127] items-center justify-center transition-transform hover:scale-105 cursor-pointer z-50"
              >
                <ChevronRight size={24} />
              </button>
            )}

            <div className="absolute bottom-5 px-4 py-1.5 rounded-full border-2 border-[#082127] bg-[#fff] text-[#082127] shadow-[3px_3px_0_#082127] text-xs font-mono font-black">
              {lightboxIndex + 1} / {images.length}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

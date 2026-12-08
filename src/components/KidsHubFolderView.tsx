import React from 'react';
import { Home, Sparkles, BookOpen, Play, Star } from 'lucide-react';
import { KIDS_TAFSIR_CHAPTERS } from '../data/kidsTafsirData';
import { KIDS_ACADEMY_VIDEOS } from '../data/kidsAcademyData';
import { KIDS_PROPHETS_STORIES } from '../data/kidsProphetsData';

interface KidsHubFolderViewProps {
  onBackHome: () => void;
  onOpenKidsTafsir: () => void;
  onOpenKidsAcademy: () => void;
  onOpenKidsProphets: () => void;
  onOpenNufaisSakinah: () => void;
}

export const KidsHubFolderView: React.FC<KidsHubFolderViewProps> = ({
  onBackHome,
  onOpenKidsTafsir,
  onOpenKidsAcademy,
  onOpenKidsProphets,
  onOpenNufaisSakinah,
}) => {
  return (
    <div className="kids-book-screen" dir="rtl">
      <div className="kids-book-bg-stars" aria-hidden="true" />

      <header className="kids-book-topbar">
        <button type="button" className="kids-top-btn" onClick={onBackHome}>
          <Home size={18} />
          <span>الرئيسية</span>
        </button>

        <div className="kids-top-brand">
          <Sparkles size={16} />
          <span>مجلّد عالم الطفل المسلم</span>
        </div>

        <span className="kids-count-badge">٤ أقسام</span>
      </header>

      <main className="academy-list-stage">
        <section className="academy-hero-banner">
          <img
            src="/art/icon-kids-folder.webp"
            alt="مجلد عالم الطفل المسلم"
            className="academy-hero-icon"
          />
          <div className="academy-hero-copy">
            <span className="kids-cover-pill">
              <Star size={13} fill="currentColor" /> كل أقسام الأطفال في مكان واحد
            </span>
            <h1>عالم الطفل المسلم — إسلام ناو</h1>
            <p>
              اختر القسم التعليمي المناسب لطفلك: تفسير جزء عمّ المدمج، تعليم الصلاة والوضوء والآداب،
              قصص الأنبياء المصوّرة، وآيات السكينة الهادئة بصوت الشيخ أحمد النفيس قبل النوم.
            </p>
          </div>
        </section>

        <div className="islam-now-featured-grid">
          {/* 1. آيات السكينة للأطفال (الشيخ أحمد النفيس — تركيز كلمة بكلمة وصور هادئة) */}
          <button
            type="button"
            id="btn-kids-folder-nufais-sakinah"
            className="islam-now-feature-card is-kids-card"
            onClick={onOpenNufaisSakinah}
          >
            <div className="feature-card-art">
              <img src="/art/icon-nufais-cinema.webp" alt="آيات السكينة للأطفال بصوت أحمد النفيس" />
            </div>
            <div className="feature-card-copy">
              <span className="feature-card-pill">
                <Sparkles size={12} /> صوت + صور + تركيز كلمةً بكلمة
              </span>
              <h3>آيات السكينة للأطفال — أحمد النفيس</h3>
              <p>تلاوة خاشعة مريحة للأعصاب قبل النوم مع صور هادئة ومتابعة كل كلمة تُتلى تلقائياً.</p>
              <span className="feature-card-cta">
                <Play size={14} fill="currentColor" /> تشغيل آيات السكينة
              </span>
            </div>
          </button>

          {/* 2. تفسير جزء عمّ للأطفال (مدمج) */}
          <button
            type="button"
            id="btn-kids-folder-tafsir"
            className="islam-now-feature-card is-kids-card"
            onClick={onOpenKidsTafsir}
          >
            <div className="feature-card-art">
              <img src="/art/cover-kids-tafsir.webp" alt="كتاب تفسير جزء عمّ للأطفال" />
            </div>
            <div className="feature-card-copy">
              <span className="feature-card-pill">
                <Sparkles size={12} /> {KIDS_TAFSIR_CHAPTERS.length} فيديو مدمج أوفلاين
              </span>
              <h3>كتاب تفسير جزء عمّ للأطفال</h3>
              <p>كتاب موشن جرافيك بتقليب الصفحات — كل سورة بفيديو مدمج داخل التطبيق ودرس مبسّط.</p>
              <span className="feature-card-cta">
                <BookOpen size={14} /> افتح كتاب التفسير
              </span>
            </div>
          </button>

          {/* 3. تعليم الصلاة والوضوء والآداب (30 درس يوتيوب) */}
          <button
            type="button"
            id="btn-kids-folder-academy"
            className="islam-now-feature-card is-kids-card"
            onClick={onOpenKidsAcademy}
          >
            <div className="feature-card-art">
              <img src="/art/icon-kids-academy.webp" alt="تعليم الصلاة والوضوء للأطفال" />
            </div>
            <div className="feature-card-copy">
              <span className="feature-card-pill">
                <Sparkles size={12} /> {KIDS_ACADEMY_VIDEOS.length} درس مرئي يوتيوب
              </span>
              <h3>تعليم الصلاة والوضوء والآداب</h3>
              <p>قائمة مصوّرة بـ ٣٠ درساً لتعليم الوضوء والصلاة وأركان الإسلام والأدعية والأخلاق.</p>
              <span className="feature-card-cta">
                <Play size={14} fill="currentColor" /> افتح قائمة الدروس
              </span>
            </div>
          </button>

          {/* 4. قصص الأنبياء للأطفال (16 قصة يوتيوب) */}
          <button
            type="button"
            id="btn-kids-folder-prophets"
            className="islam-now-feature-card is-kids-card"
            onClick={onOpenKidsProphets}
          >
            <div className="feature-card-art">
              <img src="/art/icon-prophets-stories.webp" alt="قصص الأنبياء للأطفال" />
            </div>
            <div className="feature-card-copy">
              <span className="feature-card-pill">
                <Sparkles size={12} /> {KIDS_PROPHETS_STORIES.length} قصة كرتون يوتيوب
              </span>
              <h3>قصص الأنبياء للأطفال</h3>
              <p>قائمة قصص الأنبياء والسيرة النبوية بالصور مع مشغّل تفاعلي وأزرار التالي والسابق.</p>
              <span className="feature-card-cta">
                <Play size={14} fill="currentColor" /> افتح قصص الأنبياء
              </span>
            </div>
          </button>
        </div>
      </main>
    </div>
  );
};

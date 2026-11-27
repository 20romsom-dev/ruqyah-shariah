import React, { useState, useMemo } from 'react';
import { Home, ChevronRight, ChevronLeft, CalendarDays, MapPin, Sun, Moon } from 'lucide-react';
import {
  computePrayerTimesForDate,
  formatTimeInTimezone,
  PRAYER_LABELS_AR,
  type PrayerSettings,
  type PrayerId,
} from '../utils/prayerEngine';
import { toArabicDigits } from '../utils/arabicNumerals';

interface PrayerCalendarViewProps {
  prayerSettings: PrayerSettings;
  onBackHome: () => void;
}

const WEEKDAYS_AR = ['السبت', 'الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
const PRAYER_IDS: PrayerId[] = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];

function getHijriMonthRangeLabel(year: number, monthIndex0: number): string {
  try {
    const first = new Date(year, monthIndex0, 1);
    const last = new Date(year, monthIndex0 + 1, 0);
    const fmt = new Intl.DateTimeFormat('ar-EG-u-ca-islamic', { month: 'long', year: 'numeric' });
    const a = fmt.format(first);
    const b = fmt.format(last);
    return a === b ? a : `${a} — ${b}`;
  } catch {
    return '';
  }
}

export const PrayerCalendarView: React.FC<PrayerCalendarViewProps> = ({
  prayerSettings,
  onBackHome,
}) => {
  const today = useMemo(() => new Date(), []);
  const [viewYear, setViewYear] = useState<number>(today.getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(today.getMonth()); // 0..11
  const [selectedDay, setSelectedDay] = useState<number>(today.getDate());

  const daysInMonth = useMemo(
    () => new Date(viewYear, viewMonth + 1, 0).getDate(),
    [viewYear, viewMonth]
  );

  const safeSelectedDay = Math.min(selectedDay, daysInMonth);

  // Compute all days of the month locally offline
  const monthDays = useMemo(() => {
    const arr = [];
    for (let d = 1; d <= daysInMonth; d++) {
      const dateObj = new Date(viewYear, viewMonth, d, 12, 0, 0);
      const times = computePrayerTimesForDate(prayerSettings, dateObj, 0);
      let hijriDay = '';
      try {
        hijriDay = new Intl.DateTimeFormat('ar-EG-u-ca-islamic', { day: 'numeric' }).format(dateObj);
      } catch {
        hijriDay = '';
      }
      arr.push({
        day: d,
        dateObj,
        weekdayJs: dateObj.getDay(), // 0=Sun..6=Sat
        hijriDay,
        times,
      });
    }
    return arr;
  }, [viewYear, viewMonth, daysInMonth, prayerSettings]);

  // Leading empty slots for Saturday-first Arabic calendar (Sat=0, Sun=1, ..., Fri=6)
  const leadingEmpty = useMemo(() => {
    const firstWeekdayJs = new Date(viewYear, viewMonth, 1).getDay();
    return (firstWeekdayJs + 1) % 7;
  }, [viewYear, viewMonth]);

  const selectedEntry = monthDays[safeSelectedDay - 1] || monthDays[0];

  const gregMonthTitle = useMemo(() => {
    try {
      return new Intl.DateTimeFormat('ar-EG', { month: 'long', year: 'numeric' }).format(
        new Date(viewYear, viewMonth, 1)
      );
    } catch {
      return `${viewYear}/${viewMonth + 1}`;
    }
  }, [viewYear, viewMonth]);

  const hijriMonthTitle = useMemo(
    () => getHijriMonthRangeLabel(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
    setSelectedDay(1);
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
    setSelectedDay(1);
  };

  // Compute graphical solar arc positions (0..1 across 24h) for selected day
  const arcMarkers = useMemo(() => {
    if (!selectedEntry) return [];
    const tz = selectedEntry.times.timeZone;
    return PRAYER_IDS.map((pid) => {
      const dt = selectedEntry.times[pid];
      const mins = dt.getHours() * 60 + dt.getMinutes();
      const frac = Math.max(0.04, Math.min(0.96, mins / 1440));
      const x = 24 + frac * 312;
      // Smooth sine arch peaking around Dhuhr (noon)
      const y = 94 - Math.sin(frac * Math.PI) * 66;
      return {
        id: pid,
        label: PRAYER_LABELS_AR[pid],
        timeStr: formatTimeInTimezone(dt, tz),
        x,
        y,
      };
    });
  }, [selectedEntry]);

  return (
    <div className="worship-subpage-shell calendar-page-shell" dir="rtl">
      <header className="home-menu-topbar">
        <button type="button" className="topbar-btn library-home-btn" onClick={onBackHome}>
          <Home size={15} />
          <span>الرَّئِيسِيَّة</span>
        </button>

        <div className="home-brand-pill">
          <CalendarDays size={14} className="gold-icon" />
          <span>تَقْوِيمُ مَوَاقِيتِ الصَّلَاةِ الشَّهْرِيُّ</span>
        </div>

        <button
          type="button"
          className="topbar-btn"
          onClick={() => {
            setViewYear(today.getFullYear());
            setViewMonth(today.getMonth());
            setSelectedDay(today.getDate());
          }}
        >
          <span>اليَوْم</span>
        </button>
      </header>

      <div className="calendar-scroll-stage">
        {/* Month Header & City */}
        <section className="cal-month-hero">
          <div className="cal-month-nav-row">
            <button type="button" className="cal-nav-btn" onClick={handlePrevMonth} aria-label="الشهر السابق">
              <ChevronRight size={18} />
            </button>

            <div className="cal-month-titles">
              <h1 id="cal-greg-month-title">{gregMonthTitle}</h1>
              {hijriMonthTitle && <span className="cal-hijri-sub">{hijriMonthTitle}</span>}
              <span className="cal-city-sub">
                <MapPin size={12} /> {prayerSettings.location.nameAr} • حساب فلكي محلي بدون إنترنت
              </span>
            </div>

            <button type="button" className="cal-nav-btn" onClick={handleNextMonth} aria-label="الشهر التالي">
              <ChevronLeft size={18} />
            </button>
          </div>

          {/* Live Graphical Daylight / Prayer Arc for Selected Day */}
          {selectedEntry && (
            <div className="cal-graphical-arc-box">
              <div className="cal-arc-header">
                <span>
                  <Sun size={13} className="gold-icon" /> مُخَطَّطُ مَوَاقِيتِ يَوْم{' '}
                  {toArabicDigits(selectedEntry.day)} {gregMonthTitle}
                </span>
                <span className="cal-arc-hijri-tag">
                  <Moon size={12} /> {selectedEntry.hijriDay} هـ
                </span>
              </div>

              <svg viewBox="0 0 360 118" className="cal-solar-arc-svg" aria-label="مخطط مواقيت اليوم">
                <defs>
                  <linearGradient id="calArcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#38bdf8" />
                    <stop offset="50%" stopColor="#f6d365" />
                    <stop offset="100%" stopColor="#a78bfa" />
                  </linearGradient>
                </defs>
                <path
                  d="M 24 94 Q 180 -28 336 94"
                  fill="none"
                  stroke="url(#calArcGrad)"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <line x1="16" y1="96" x2="344" y2="96" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
                {arcMarkers.map((m) => (
                  <g key={m.id}>
                    <circle
                      cx={m.x}
                      cy={m.y}
                      r={m.id === 'sunrise' ? 4.2 : 5.4}
                      fill={m.id === 'sunrise' ? '#fbbf24' : '#10b981'}
                      stroke="#fff7d6"
                      strokeWidth="1.4"
                    />
                    <text
                      x={m.x}
                      y={m.y - 9}
                      textAnchor="middle"
                      fill="#fef3c7"
                      fontSize="8.5"
                      fontWeight="700"
                    >
                      {m.label}
                    </text>
                  </g>
                ))}
              </svg>

              <div className="cal-selected-6-grid">
                {arcMarkers.map((m) => (
                  <div
                    key={m.id}
                    className={`cal-sel-pill ${m.id === 'sunrise' ? 'is-sunrise' : ''}`}
                  >
                    <small>{m.label}</small>
                    <strong>{m.timeStr}</strong>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Interactive Monthly Calendar Grid */}
        <section className="cal-grid-card">
          <div className="cal-weekdays-row">
            {WEEKDAYS_AR.map((w, i) => (
              <span key={w} className={i === 6 ? 'is-friday-head' : ''}>
                {w}
              </span>
            ))}
          </div>

          <div className="cal-days-grid">
            {Array.from({ length: leadingEmpty }).map((_, i) => (
              <div key={`empty_${i}`} className="cal-day-cell is-empty" />
            ))}

            {monthDays.map((entry) => {
              const isToday =
                viewYear === today.getFullYear() &&
                viewMonth === today.getMonth() &&
                entry.day === today.getDate();
              const isSelected = entry.day === safeSelectedDay;
              const isFriday = entry.weekdayJs === 5;

              return (
                <button
                  key={entry.day}
                  type="button"
                  className={`cal-day-cell ${isToday ? 'is-today' : ''} ${
                    isSelected ? 'is-selected' : ''
                  } ${isFriday ? 'is-friday' : ''}`}
                  onClick={() => setSelectedDay(entry.day)}
                >
                  <strong className="cal-day-num">{toArabicDigits(entry.day)}</strong>
                  <span className="cal-day-hijri">{entry.hijriDay}</span>
                  <span className="cal-day-mini-time">
                    {formatTimeInTimezone(entry.times.fajr, entry.times.timeZone).replace(/\s*[صم]/g, '')}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};

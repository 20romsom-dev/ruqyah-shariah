import React, { useState, useEffect, useCallback } from 'react';
import { Home, MapPin, Navigation, RefreshCw, ExternalLink, Loader2, Compass } from 'lucide-react';
import type { PrayerSettings } from '../utils/prayerEngine';
import { toArabicDigits } from '../utils/arabicNumerals';

interface NearbyMosqueItem {
  id: string;
  name: string;
  lat: number;
  lng: number;
  distanceMeters: number;
  directionAr: string;
  address?: string;
}

interface NearbyMosquesViewProps {
  prayerSettings: PrayerSettings;
  onRefreshGpsLocation: () => Promise<void>;
  onBackHome: () => void;
}

const MOSQUES_CACHE_KEY = 'ruqyah_nearby_mosques_cache_v1';

function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function bearingDirectionAr(lat1: number, lon1: number, lat2: number, lon2: number): string {
  const y = Math.sin(((lon2 - lon1) * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180);
  const x =
    Math.cos((lat1 * Math.PI) / 180) * Math.sin((lat2 * Math.PI) / 180) -
    Math.sin((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.cos(((lon2 - lon1) * Math.PI) / 180);
  const deg = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
  const dirs = ['شمالاً', 'شمال شرق', 'شرقاً', 'جنوب شرق', 'جنوباً', 'جنوب غرب', 'غرباً', 'شمال غرب'];
  return dirs[Math.round(deg / 45) % 8];
}

function formatDistanceAr(meters: number): string {
  if (meters < 1000) return `${toArabicDigits(Math.round(meters))} متر`;
  return `${toArabicDigits((meters / 1000).toFixed(2))} كم`;
}

export const NearbyMosquesView: React.FC<NearbyMosquesViewProps> = ({
  prayerSettings,
  onRefreshGpsLocation,
  onBackHome,
}) => {
  const { lat, lng, nameAr } = prayerSettings.location;
  const [mosques, setMosques] = useState<NearbyMosqueItem[]>(() => {
    try {
      const cached = JSON.parse(localStorage.getItem(MOSQUES_CACHE_KEY) || 'null');
      return Array.isArray(cached) ? cached : [];
    } catch {
      return [];
    }
  });
  const [loading, setLoading] = useState<boolean>(false);
  const [statusNote, setStatusNote] = useState<string>('');

  const fetchNearbyMosques = useCallback(async () => {
    setLoading(true);
    setStatusNote('جارٍ البحث عن أقرب المساجد حول موقعك الحالي...');
    try {
      const query = `[out:json][timeout:14];(node["amenity"="place_of_worship"]["religion"="muslim"](around:3500,${lat},${lng});way["amenity"="place_of_worship"]["religion"="muslim"](around:3500,${lat},${lng}););out center 25;`;
      const res = await fetch('https://overpass-api.de/api/interpreter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
        body: `data=${encodeURIComponent(query)}`,
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const elements = Array.isArray(data.elements) ? data.elements : [];

      const parsed: NearbyMosqueItem[] = elements
        .map((el: { id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> }) => {
          const mLat = el.lat ?? el.center?.lat;
          const mLng = el.lon ?? el.center?.lon;
          if (typeof mLat !== 'number' || typeof mLng !== 'number') return null;
          const tags = el.tags || {};
          const mName = tags['name:ar'] || tags.name || tags['name:en'] || 'مسجد قريب';
          const dist = haversineMeters(lat, lng, mLat, mLng);
          return {
            id: String(el.id),
            name: mName,
            lat: mLat,
            lng: mLng,
            distanceMeters: dist,
            directionAr: bearingDirectionAr(lat, lng, mLat, mLng),
            address: tags['addr:street'] || tags['addr:district'] || '',
          };
        })
        .filter(Boolean)
        .sort((a: NearbyMosqueItem, b: NearbyMosqueItem) => a.distanceMeters - b.distanceMeters)
        .slice(0, 20);

      setMosques(parsed);
      try {
        localStorage.setItem(MOSQUES_CACHE_KEY, JSON.stringify(parsed));
      } catch {
        // ignore
      }
      setStatusNote(
        parsed.length > 0
          ? `تم العثور على ${toArabicDigits(parsed.length)} مسجداً في نطاق ٣.٥ كم`
          : 'لم تُسجّل مساجد قريبة في خرائط OpenStreetMap لهذا النطاق — يمكنك الفتح مباشرة على خرائط جوجل.'
      );
    } catch {
      setStatusNote(
        'تعذّر الاتصال بخادم الخرائط الآن (أو الهاتف في وضع عدم الاتصال) — يمكنك فتح المساجد القريبة مباشرة في تطبيق خرائط جوجل.'
      );
    } finally {
      setLoading(false);
    }
  }, [lat, lng]);

  useEffect(() => {
    fetchNearbyMosques();
  }, [fetchNearbyMosques]);

  const googleMapsSearchUrl = `https://www.google.com/maps/search/mosque/@${lat},${lng},15z`;

  return (
    <div className="worship-subpage-shell mosques-page-shell" dir="rtl">
      <header className="home-menu-topbar">
        <button type="button" className="topbar-btn library-home-btn" onClick={onBackHome}>
          <Home size={15} />
          <span>الرَّئِيسِيَّة</span>
        </button>

        <div className="home-brand-pill">
          <MapPin size={14} className="gold-icon" />
          <span>المَسَاجِدُ القَرِيبَةُ مِنْ مَوْقِعِكَ</span>
        </div>

        <button
          type="button"
          className="topbar-btn"
          onClick={async () => {
            await onRefreshGpsLocation();
            fetchNearbyMosques();
          }}
        >
          <RefreshCw size={14} className={loading ? 'spin-icon' : ''} />
          <span>تَحْدِيث</span>
        </button>
      </header>

      <div className="mosques-scroll-stage">
        <section className="mosques-hero-card">
          <div className="mosques-loc-line">
            <MapPin size={16} className="gold-icon" />
            <div>
              <strong>الموقع الحالي: {nameAr}</strong>
              <small>
                الإحداثيات: {lat.toFixed(4)}° شمالاً، {lng.toFixed(4)}° شرقاً
              </small>
            </div>
          </div>

          <a
            href={googleMapsSearchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mosques-gmaps-all-btn"
          >
            <ExternalLink size={15} />
            <span>عَرْضُ جَمِيعِ المَسَاجِدِ القَرِيبَةِ عَلَى خَرَائِطِ جُوجِل</span>
          </a>

          {statusNote && (
            <p className="mosques-status-note">
              {loading && <Loader2 size={13} className="spin-icon" />} {statusNote}
            </p>
          )}
        </section>

        <div className="mosques-list-grid">
          {mosques.map((m) => (
            <div key={m.id} className="mosque-item-card">
              <div className="mosque-item-main">
                <h3>{m.name}</h3>
                {m.address && <small className="mosque-addr">{m.address}</small>}
                <div className="mosque-meta-pills">
                  <span className="mosque-dist-pill">
                    <Compass size={12} /> {formatDistanceAr(m.distanceMeters)} ({m.directionAr})
                  </span>
                </div>
              </div>

              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${m.lat},${m.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mosque-dir-btn"
              >
                <Navigation size={14} />
                <span>المَسَار</span>
              </a>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

import React, { useEffect, useRef, useState, useCallback } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { motion, AnimatePresence } from 'framer-motion';
import { LocateFixed, MapPin, Search, Loader2, Navigation, X } from 'lucide-react';
import { SPRING_SNAPPY } from './MotionPrimitives.jsx';
import { useToast } from '../context/ToastContext.jsx';

const OUTLET_COORDS = { lat: -6.732023, lng: 108.552316 };

export const CIREBON_LANDMARKS = [
  { label: 'Kesambi (Outlet)', lat: -6.732023, lng: 108.552316, address: 'Jl. Kesambi No. 18, Kesambi, Kota Cirebon', district: 'Kesambi, Kota Cirebon' },
  { label: 'Kampus UMC Watubelah', lat: -6.75741, lng: 108.49792, address: 'Jl. Fatahillah No. 40, Watubelah, Sumber, Cirebon', district: 'Sumber, Cirebon' },
  { label: 'CSB Mall / Cipto', lat: -6.71862, lng: 108.55045, address: 'Jl. Dr. Cipto Mangunkusumo, Pekiringan, Cirebon', district: 'Kesambi, Kota Cirebon' },
  { label: 'Kejaksan / Stasiun', lat: -6.70581, lng: 108.55532, address: 'Jl. Siliwangi, Kejaksan, Kota Cirebon', district: 'Kejaksan, Kota Cirebon' },
  { label: 'Harjamukti / Perumnas', lat: -6.75312, lng: 108.56125, address: 'Perumnas Harjamukti, Kota Cirebon', district: 'Harjamukti, Kota Cirebon' },
];

export function haversineKm(lat1, lng1, lat2 = OUTLET_COORDS.lat, lng2 = OUTLET_COORDS.lng) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Number((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1));
}

function formatNominatimAddress(data) {
  const a = data?.address || {};
  const street = [a.road || a.pedestrian || a.residential || a.neighbourhood || a.hamlet, a.house_number]
    .filter(Boolean)
    .join(' No. ');
  const village = a.village || a.suburb || a.quarter || a.city_block;
  const subdistrict = a.city_district || a.subdistrict || a.municipality;
  const city = a.city || a.town || a.county || a.state_district;
  const parts = [street, village, subdistrict, city, a.postcode].filter(Boolean);
  const unique = parts.filter((v, idx) => parts.indexOf(v) === idx);
  const full = unique.length >= 2 ? unique.join(', ') : (data?.display_name || '').split(',').slice(0, 4).join(', ').trim();
  const district = [subdistrict || village, city].filter(Boolean).join(', ') || 'Cirebon';
  return { address: full, district };
}

async function reverseGeocode(lat, lng, signal) {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&accept-language=id&addressdetails=1`;
  const resp = await fetch(url, { headers: { Accept: 'application/json' }, signal });
  if (!resp.ok) throw new Error('reverse_failed');
  const data = await resp.json();
  return formatNominatimAddress(data);
}

async function searchPlaces(query, signal) {
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(query)}&countrycodes=id&accept-language=id&addressdetails=1&limit=5&viewbox=108.35,-6.60,108.75,-6.90`;
  const resp = await fetch(url, { headers: { Accept: 'application/json' }, signal });
  if (!resp.ok) return [];
  const list = await resp.json();
  return (Array.isArray(list) ? list : []).map((item) => {
    const parsed = formatNominatimAddress(item);
    return {
      lat: Number(Number(item.lat).toFixed(6)),
      lng: Number(Number(item.lon).toFixed(6)),
      title: item.name || parsed.address.split(',')[0] || item.display_name,
      address: parsed.address || item.display_name,
      district: parsed.district,
    };
  });
}

export function MapPicker({ lat = OUTLET_COORDS.lat, lng = OUTLET_COORDS.lng, onChange }) {
  const { showToast } = useToast();
  const [locating, setLocating] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [resolvedText, setResolvedText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [suggestions, setSuggestions] = useState([]);

  const mapElRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const onChangeRef = useRef(onChange);
  const revAbortRef = useRef(null);
  onChangeRef.current = onChange;

  const resolveAndEmit = useCallback(async (nextLat, nextLng, presetAddress, presetDistrict) => {
    const cleanLat = Number(Number(nextLat).toFixed(6));
    const cleanLng = Number(Number(nextLng).toFixed(6));
    if (presetAddress) {
      setResolvedText(presetAddress);
      onChangeRef.current?.({ lat: cleanLat, lng: cleanLng, address: presetAddress, district: presetDistrict });
      return;
    }
    onChangeRef.current?.({ lat: cleanLat, lng: cleanLng });
    if (revAbortRef.current) revAbortRef.current.abort();
    const controller = new AbortController();
    revAbortRef.current = controller;
    setResolving(true);
    try {
      const { address, district } = await reverseGeocode(cleanLat, cleanLng, controller.signal);
      if (address) {
        setResolvedText(address);
        onChangeRef.current?.({ lat: cleanLat, lng: cleanLng, address, district });
      }
    } catch (err) {
      if (err?.name !== 'AbortError') {
        setResolvedText(`Koordinat ${cleanLat}, ${cleanLng}`);
      }
    } finally {
      if (!controller.signal.aborted) setResolving(false);
    }
  }, []);

  useEffect(() => {
    if (!mapElRef.current || mapRef.current) return;

    const map = L.map(mapElRef.current, { zoomControl: true }).setView([lat, lng], 15);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap',
      maxZoom: 19,
    }).addTo(map);

    const pinIcon = L.divIcon({
      className: 'laundryku-map-pin',
      html: `<div style="position:relative;width:36px;height:44px;display:flex;flex-direction:column;align-items:center;">
        <div style="width:32px;height:32px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:linear-gradient(135deg,#1E8A78,#156156);border:3px solid #fff;box-shadow:0 8px 20px rgba(21,97,86,0.48);display:flex;align-items:center;justify-content:center;">
          <div style="width:10px;height:10px;border-radius:99px;background:#fff;transform:rotate(45deg);"></div>
        </div>
        <div style="width:12px;height:4px;border-radius:99px;background:rgba(17,24,28,0.28);margin-top:3px;"></div>
      </div>`,
      iconSize: [36, 44],
      iconAnchor: [18, 40],
    });

    const marker = L.marker([lat, lng], { draggable: true, icon: pinIcon }).addTo(map);
    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      resolveAndEmit(pos.lat, pos.lng);
    });

    map.on('click', (e) => {
      marker.setLatLng(e.latlng);
      resolveAndEmit(e.latlng.lat, e.latlng.lng);
    });

    mapRef.current = map;
    markerRef.current = marker;
    const resizeTimer = setTimeout(() => {
      map.invalidateSize();
    }, 320);

    return () => {
      clearTimeout(resizeTimer);
      if (revAbortRef.current) revAbortRef.current.abort();
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, [resolveAndEmit]);

  useEffect(() => {
    if (mapRef.current && markerRef.current && lat && lng) {
      markerRef.current.setLatLng([lat, lng]);
      mapRef.current.flyTo([lat, lng], Math.max(mapRef.current.getZoom(), 15), { duration: 0.45 });
    }
  }, [lat, lng]);

  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 3) {
      setSuggestions([]);
      setSearching(false);
      return undefined;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await searchPlaces(q, controller.signal);
        setSuggestions(res);
      } catch {
        // ignore abort
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    }, 450);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery]);

  const locateGps = () => {
    if (!navigator.geolocation) {
      showToast('Browser Anda belum mendukung deteksi GPS lokasi saat ini.', 'error');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        setLocating(false);
        await resolveAndEmit(pos.coords.latitude, pos.coords.longitude);
        showToast('Lokasi saat ini berhasil dideteksi & alamat diisi otomatis.');
      },
      (err) => {
        setLocating(false);
        const msg =
          err?.code === 1
            ? 'Izin lokasi ditolak browser. Aktifkan izin lokasi di bilah alamat browser atau geser pin di peta.'
            : 'Gagal menangkap sinyal GPS. Pastikan GPS aktif atau cari nama jalan di atas peta.';
        showToast(msg, 'error');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 15000 }
    );
  };

  const distance = haversineKm(lat, lng);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {/* Shopee-Style Prominent "Gunakan Lokasi Saat Ini" Card Button */}
      <motion.button
        type="button"
        whileHover={{ y: -1 }}
        whileTap={{ scale: 0.985 }}
        transition={SPRING_SNAPPY}
        disabled={locating}
        onClick={locateGps}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          padding: '12px 15px',
          borderRadius: 16,
          border: '1.5px solid rgba(21, 97, 86, 0.28)',
          background: 'linear-gradient(135deg, rgba(21, 97, 86, 0.08) 0%, rgba(120, 223, 202, 0.14) 100%)',
          cursor: locating ? 'wait' : 'pointer',
          textAlign: 'left',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 11, minWidth: 0 }}>
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 12,
              background: 'var(--brand-primary)',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              boxShadow: '0 6px 14px rgba(21, 97, 86, 0.32)',
            }}
          >
            {locating ? <Loader2 size={18} className="spin-icon" /> : <LocateFixed size={18} />}
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 13.5, fontWeight: 800, color: 'var(--brand-primary)' }}>
              {locating ? 'Mendeteksi Lokasi GPS Saat Ini...' : 'Gunakan Lokasi Saat Ini'}
            </div>
            <div style={{ fontSize: 12, color: 'var(--ink-secondary)', marginTop: 1 }}>
              Otomatis pasang pin GPS &amp; isi nama jalan lengkap
            </div>
          </div>
        </div>
        <Navigation size={16} color="var(--brand-primary)" style={{ flexShrink: 0 }} />
      </motion.button>

      {/* Live Address Search Box */}
      <div style={{ position: 'relative' }}>
        <Search
          size={15}
          style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-muted)', pointerEvents: 'none' }}
        />
        <input
          type="text"
          className="field-input"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Cari nama jalan, perumahan, atau gedung..."
          style={{ paddingLeft: 36, paddingRight: searchQuery ? 36 : 14, borderRadius: 14, fontSize: 13.5 }}
        />
        {(searching || searchQuery) && (
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSuggestions([]);
            }}
            aria-label="Hapus pencarian"
            style={{
              position: 'absolute',
              right: 8,
              top: '50%',
              transform: 'translateY(-50%)',
              border: 'none',
              background: 'transparent',
              color: 'var(--ink-muted)',
              cursor: 'pointer',
              padding: 4,
              display: 'flex',
            }}
          >
            {searching ? <Loader2 size={15} className="spin-icon" /> : <X size={15} />}
          </button>
        )}

        <AnimatePresence>
          {suggestions.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              transition={SPRING_SNAPPY}
              className="surface-card-sm"
              style={{
                position: 'absolute',
                top: 'calc(100% + 6px)',
                left: 0,
                right: 0,
                zIndex: 30,
                padding: 6,
                boxShadow: 'var(--shadow-float)',
                maxHeight: 220,
                overflowY: 'auto',
              }}
            >
              {suggestions.map((s, idx) => (
                <button
                  key={`${s.lat}-${s.lng}-${idx}`}
                  type="button"
                  onClick={() => {
                    resolveAndEmit(s.lat, s.lng, s.address, s.district);
                    setSearchQuery('');
                    setSuggestions([]);
                  }}
                  style={{
                    width: '100%',
                    border: 'none',
                    background: 'transparent',
                    textAlign: 'left',
                    padding: '9px 10px',
                    borderRadius: 10,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 9,
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--bg-subtle)'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
                >
                  <MapPin size={15} color="var(--brand-primary)" style={{ flexShrink: 0, marginTop: 2 }} />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--ink-primary)' }}>{s.title}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', lineHeight: 1.35 }}>{s.address}</div>
                  </div>
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Quick Cirebon Landmarks */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {CIREBON_LANDMARKS.map((lm) => (
          <button
            key={lm.label}
            type="button"
            className="btn btn-secondary btn-sm"
            style={{ padding: '5px 11px', fontSize: 11.5 }}
            onClick={() => resolveAndEmit(lm.lat, lm.lng, lm.address, lm.district)}
          >
            {lm.label}
          </button>
        ))}
      </div>

      {/* Interactive Map with Floating Shopee-style GPS Target Button */}
      <div style={{ position: 'relative' }}>
        <div
          ref={mapElRef}
          style={{
            width: '100%',
            height: 235,
            borderRadius: 18,
            overflow: 'hidden',
            border: '1px solid var(--border-strong)',
            zIndex: 1,
          }}
        />
        <motion.button
          type="button"
          whileHover={{ scale: 1.07 }}
          whileTap={{ scale: 0.9 }}
          transition={SPRING_SNAPPY}
          onClick={locateGps}
          disabled={locating}
          title="Lokasi Saat Ini"
          aria-label="Gunakan Lokasi Saat Ini"
          style={{
            position: 'absolute',
            right: 12,
            bottom: 24,
            zIndex: 10,
            width: 42,
            height: 42,
            borderRadius: 999,
            border: '1px solid rgba(21,97,86,0.18)',
            background: '#FFFFFF',
            color: 'var(--brand-primary)',
            boxShadow: '0 8px 20px rgba(17, 24, 28, 0.22)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
          }}
        >
          {locating ? <Loader2 size={19} className="spin-icon" /> : <LocateFixed size={19} />}
        </motion.button>
      </div>

      {/* Live Resolved Address Preview Strip */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          padding: '10px 13px',
          borderRadius: 14,
          background: 'var(--bg-subtle)',
          border: '1px solid var(--border-hairline)',
          fontSize: 12.5,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
          {resolving ? (
            <Loader2 size={15} color="var(--brand-primary)" className="spin-icon" style={{ flexShrink: 0 }} />
          ) : (
            <MapPin size={15} color="var(--brand-primary)" style={{ flexShrink: 0 }} />
          )}
          <span style={{ color: 'var(--ink-primary)', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {resolving
              ? 'Mengambil nama jalan otomatis...'
              : resolvedText || `Geser atau ketuk pin peta · ${lat.toFixed(4)}, ${lng.toFixed(4)}`}
          </span>
        </div>
        <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--brand-primary)', whiteSpace: 'nowrap', flexShrink: 0 }}>
          {distance} km
        </span>
      </div>
    </div>
  );
}

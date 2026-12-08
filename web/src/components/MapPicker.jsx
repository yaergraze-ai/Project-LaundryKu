import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Navigation, MapPin } from 'lucide-react';
import { SpringButton } from './MotionPrimitives.jsx';
import { useToast } from '../context/ToastContext.jsx';

const OUTLET_COORDS = { lat: -6.732023, lng: 108.552316 };

export const CIREBON_LANDMARKS = [
  { label: 'Kesambi (Outlet)', lat: -6.732023, lng: 108.552316, address: 'Jl. Kesambi No. 18, Kesambi, Kota Cirebon' },
  { label: 'Kampus UMC Watubelah', lat: -6.75741, lng: 108.49792, address: 'Jl. Fatahillah No. 40, Watubelah, Sumber, Cirebon' },
  { label: 'CSB Mall / Cipto', lat: -6.71862, lng: 108.55045, address: 'Jl. Dr. Cipto Mangunkusumo, Pekiringan, Cirebon' },
  { label: 'Kejaksan / Stasiun', lat: -6.70581, lng: 108.55532, address: 'Jl. Siliwangi, Kejaksan, Kota Cirebon' },
  { label: 'Harjamukti / Perumnas', lat: -6.75312, lng: 108.56125, address: 'Perumnas Harjamukti, Kota Cirebon' },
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

export function MapPicker({ lat = OUTLET_COORDS.lat, lng = OUTLET_COORDS.lng, onChange }) {
  const { showToast } = useToast();
  const [locating, setLocating] = useState(false);
  const mapElRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);

  useEffect(() => {
    if (!mapElRef.current || mapRef.current) return;

    const map = L.map(mapElRef.current, { zoomControl: true }).setView([lat, lng], 14);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap',
      maxZoom: 18,
    }).addTo(map);

    const pinIcon = L.divIcon({
      className: 'laundryku-map-pin',
      html: `<div style="width:28px;height:28px;border-radius:99px;background:#156156;border:3px solid #fff;box-shadow:0 6px 18px rgba(21,97,86,0.45);display:flex;align-items:center;justify-content:center;color:#fff;font-weight:800;font-size:13px;">★</div>`,
      iconSize: [28, 28],
      iconAnchor: [14, 14],
    });

    const marker = L.marker([lat, lng], { draggable: true, icon: pinIcon }).addTo(map);
    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      onChange?.({ lat: Number(pos.lat.toFixed(6)), lng: Number(pos.lng.toFixed(6)) });
    });

    map.on('click', (e) => {
      marker.setLatLng(e.latlng);
      onChange?.({ lat: Number(e.latlng.lat.toFixed(6)), lng: Number(e.latlng.lng.toFixed(6)) });
    });

    mapRef.current = map;
    markerRef.current = marker;
    const resizeTimer = setTimeout(() => {
      map.invalidateSize();
    }, 320);

    return () => {
      clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (mapRef.current && markerRef.current && lat && lng) {
      markerRef.current.setLatLng([lat, lng]);
      mapRef.current.panTo([lat, lng], { animate: true });
    }
  }, [lat, lng]);

  const locateGps = () => {
    if (!navigator.geolocation) {
      showToast('Browser Anda belum mendukung pencarian lokasi GPS.', 'error');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        onChange?.({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        });
        showToast('Titik GPS lokasi Anda berhasil dipasang.');
      },
      (err) => {
        setLocating(false);
        const msg =
          err?.code === 1
            ? 'Izin lokasi ditolak browser. Aktifkan izin lokasi atau geser pin peta secara manual.'
            : 'Gagal mendapatkan sinyal GPS. Pilih titik patokan atau geser pin peta secara manual.';
        showToast(msg, 'error');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const distance = haversineKm(lat, lng);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 700, color: 'var(--brand-primary)' }}>
          <MapPin size={15} /> Titik Jemput Peta · {distance} km dari Outlet Kesambi
        </div>
        <SpringButton className="btn btn-soft btn-sm" disabled={locating} onClick={locateGps}>
          <Navigation size={13} /> {locating ? 'Mencari GPS...' : 'Lokasi GPS Saya'}
        </SpringButton>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {CIREBON_LANDMARKS.map((lm) => (
          <button
            key={lm.label}
            type="button"
            className="btn btn-secondary btn-sm"
            style={{ padding: '5px 11px', fontSize: 11.5 }}
            onClick={() => onChange?.({ lat: lm.lat, lng: lm.lng, address: lm.address })}
          >
            {lm.label}
          </button>
        ))}
      </div>

      <div
        ref={mapElRef}
        style={{
          width: '100%',
          height: 220,
          borderRadius: 18,
          overflow: 'hidden',
          border: '1px solid var(--border-strong)',
          zIndex: 1,
        }}
      />
    </div>
  );
}

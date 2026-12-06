import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export default function MapView({ center, items = [] }) {
  const ref = useRef(null);

  useEffect(() => {
    if (!ref.current || center?.lat == null || center?.lng == null) return;

    const map = L.map(ref.current).setView([center.lat, center.lng], 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    L.circleMarker([center.lat, center.lng], {
      radius: 8,
      color: '#1d4ed8',
      fillColor: '#3b82f6',
      fillOpacity: 0.9,
      weight: 2,
    })
      .addTo(map)
      .bindPopup('<strong>Search centre</strong>');

    items.forEach((i) => {
      const coords = i.location?.coordinates;
      if (!Array.isArray(coords) || coords.length < 2) return;
      const [lng, lat] = coords;
      const popupEl = document.createElement('div');
      const strong = document.createElement('strong');
      strong.textContent = i.name || 'Professional';
      popupEl.appendChild(strong);
      if (i.distanceKm != null) {
        popupEl.appendChild(document.createElement('br'));
        popupEl.appendChild(document.createTextNode(`${i.distanceKm} km away`));
      }
      L.circleMarker([lat, lng], {
        radius: 8,
        color: '#0f513f',
        fillColor: '#16745b',
        fillOpacity: 0.9,
        weight: 2,
      })
        .addTo(map)
        .bindPopup(popupEl);
    });

    return () => {
      map.remove();
    };
  }, [center?.lat, center?.lng, items]);

  return <div ref={ref} style={{ height: 360, borderRadius: 16, overflow: 'hidden', zIndex: 0 }} />;
}

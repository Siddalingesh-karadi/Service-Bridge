import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export default function MapView({ center, items = [] }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);
  const initialCenterRef = useRef(center);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return undefined;
    const init = initialCenterRef.current;
    const map = L.map(containerRef.current).setView([init?.lat || 13.9299, init?.lng || 75.5681], 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);
    const layer = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerRef.current = layer;
    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer || center?.lat == null || center?.lng == null) return;

    map.setView([center.lat, center.lng], map.getZoom() || 13);
    layer.clearLayers();

    L.circleMarker([center.lat, center.lng], {
      radius: 8,
      color: '#1d4ed8',
      fillColor: '#3b82f6',
      fillOpacity: 0.9,
      weight: 2,
    })
      .addTo(layer)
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
        .addTo(layer)
        .bindPopup(popupEl);
    });
  }, [center?.lat, center?.lng, items]);

  return <div ref={containerRef} style={{ height: 360, borderRadius: 16, overflow: 'hidden', zIndex: 0 }} />;
}

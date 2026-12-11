'use client';

import { useEffect, useRef } from 'react';
import { Compass } from 'lucide-react';
import campus from '../campus.json';
import { measureInDocument, onScrollFrame } from '../scroll-frame';
import s from './campus-map.module.css';

const points = campus.features[0].geometry.coordinates[0];
const longitude = points.map(([lng]) => lng);
const latitude = points.map(([, lat]) => lat);
const minLng = Math.min(...longitude);
const maxLng = Math.max(...longitude);
const minLat = Math.min(...latitude);
const maxLat = Math.max(...latitude);
const width = (maxLng - minLng) * Math.cos(((minLat + maxLat) / 2) * Math.PI / 180);
const height = maxLat - minLat;
const scale = 700 / Math.max(width, height);
const polygon = points.map(([lng, lat]) => {
  const x = 450 + (lng - (minLng + maxLng) / 2) * Math.cos(((minLat + maxLat) / 2) * Math.PI / 180) * scale;
  const y = 450 - (lat - (minLat + maxLat) / 2) * scale;
  return `${x},${y}`;
}).join(' ');

/* Capas de roca bajo la superficie: los primeros niveles forman el acantilado
   y los siguientes se estrechan como la base de una isla flotante. */
const ROCK_LAYERS = 16;
const LAYER_GAP = 4;
const rockShades = ['#8a3a3f', '#7a1e30', '#64121f', '#4f000b', '#3a0008', '#2a0006'];
const rockLayers = Array.from({ length: ROCK_LAYERS }, (_, index) => {
  const t = (index + 1) / ROCK_LAYERS;
  const taper = t < 0.2 ? 1 - t * 0.15 : 0.97 - Math.pow((t - 0.2) / 0.8, 1.3) * 0.72;
  const shade = rockShades[Math.min(rockShades.length - 1, Math.floor(t * rockShades.length))];
  return <div key={index} className={s.layer} style={{ transform: `translateZ(${-(index + 1) * LAYER_GAP}px) scale(${taper})` }} aria-hidden="true">
    <svg viewBox="0 0 900 900"><polygon points={polygon} fill={shade} stroke={shade} strokeWidth="6" strokeLinejoin="round" /></svg>
  </div>;
});

const surface = <div className={s.layer} aria-hidden="true">
  <svg viewBox="0 0 900 900">
    <defs>
      <linearGradient id="campus-surface" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#c99a92" />
        <stop offset=".55" stopColor="#a85b60" />
        <stop offset="1" stopColor="#8a3a3f" />
      </linearGradient>
    </defs>
    <polygon points={polygon} fill="url(#campus-surface)" stroke="#4f000b" strokeWidth="6" strokeLinejoin="round" />
    <polygon points={polygon} transform="translate(450 450) scale(.9) translate(-450 -450)" fill="none" stroke="#faf7f3" strokeOpacity=".55" strokeWidth="3" strokeDasharray="10 12" strokeLinejoin="round" />
  </svg>
</div>;

/* Vista fija (no manipulable): solo se anima con el scroll. */
const TILT = 62;
const ROTATION = -18;

export function CampusMap() {
  const frame = useRef<HTMLDivElement>(null);

  /* Descenso ligado al scroll: la isla baja mientras la sección recorre el viewport. */
  useEffect(() => {
    const node = frame.current;
    if (!node || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let box = { top: 0, height: 0 };
    let viewport = window.innerHeight;
    let lastSpin = '';
    // Fotograma compartido y medidas en caché; fuera de pantalla el progreso queda en 0/1 y no se escribe nada.
    return onScrollFrame((layoutChanged) => {
      if (layoutChanged) {
        box = measureInDocument(node);
        viewport = window.innerHeight;
      }
      const top = box.top - window.scrollY;
      const progress = Math.max(0, Math.min(1, (viewport - top) / (viewport + box.height)));
      // Gira como un tocadiscos: el borde cercano va de izquierda a derecha mientras
      // se baja. La isla no se desplaza con la página (sin --drop).
      const spin = `${((0.5 - progress) * 70).toFixed(2)}deg`;
      if (spin === lastSpin) return;
      lastSpin = spin;
      node.style.setProperty('--spin', spin);
    });
  }, []);

  return <section className={s.section} aria-labelledby="campus-map-title">
    <div className={s.heading}><div><span className={s.label}>CAMPUS UNSCH</span><h2 id="campus-map-title">Explora nuestro campus.</h2><p>El perímetro de la Ciudad Universitaria de la UNSCH, en Ayacucho.</p></div></div>
    <div className={s.frame} ref={frame}>
      <div className={s.canvas} role="img" aria-label="Ilustración tridimensional del perímetro del campus de la UNSCH como isla flotante">
        <div className={s.drift}>
          <div className={s.float}>
            <div className={s.scene} style={{ transform: `rotateX(${TILT}deg) rotateZ(calc(${ROTATION}deg + var(--spin, 0deg)))` }}>
              <div className={s.shadow} aria-hidden="true" />
              {rockLayers}
              {surface}
            </div>
            <div className={s.nametag} aria-hidden="true"><span className={s.nametagDot} /><strong>UNSCH</strong><small>Ciudad Universitaria</small></div>
          </div>
        </div>
        <span className={`${s.rock} ${s.rockA}`} aria-hidden="true" />
        <span className={`${s.rock} ${s.rockB}`} aria-hidden="true" />
        <span className={`${s.rock} ${s.rockC}`} aria-hidden="true" />
      </div>
      <div className={s.caption}><Compass size={16} aria-hidden="true" /><span>Perímetro del campus</span><small>Vista ilustrativa · GeoJSON proporcionado</small></div>
    </div>
    <p className={s.note}>El archivo delimita el campus; no contiene edificios ni datos de elevación.</p>
  </section>;
}

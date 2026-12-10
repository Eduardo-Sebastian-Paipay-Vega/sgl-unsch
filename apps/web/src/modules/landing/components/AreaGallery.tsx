'use client';

import Image from 'next/image';
import { useRef } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import s from '../alike.module.css';

/** Capturas reales del sistema (sesión ADMIN con la semilla demo), en public/brand/modulos/. */
const areas = [
  { title: 'Inventario', text: 'Bienes y equipos con trazabilidad.', tone: 'rose', shot: '/brand/modulos/inventario.webp', alt: 'Inventario general de activos del SGL con filtros y tabla de bienes' },
  { title: 'Soporte', text: 'Incidencias y mantenimiento en un solo lugar.', tone: 'wine', shot: '/brand/modulos/soporte.webp', alt: 'Bandeja de incidencias del SGL con indicadores por estado' },
  { title: 'Laboratorios', text: 'Espacios que hacen posible aprender e investigar.', tone: 'gold', shot: '/brand/modulos/laboratorios.webp', alt: 'Directorio de laboratorios del SGL en vista de grilla' },
  { title: 'Analítica', text: 'Información para una mejor gestión.', tone: 'sand', shot: '/brand/modulos/analitica.webp', alt: 'Centro de reportes estructurados del SGL con plantillas oficiales' }
];

export function AreaGallery() {
  const gallery = useRef<HTMLDivElement>(null);
  const move = (direction: number) => gallery.current?.scrollBy({ left: direction * 316, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  return <>
    <div className={s.gallery} ref={gallery} tabIndex={0} aria-label="Áreas de gestión">
      {areas.map(({ title, text, tone, shot, alt }, i) => <article key={title} className={s.galleryItem}><div className={`${s.galleryVisual} ${s[tone]}`}><div className={`${s.visualWindow} ${s.visualWindowShot}`}><div className={s.windowBar}><span /><span /><span /></div><div className={s.windowShot}><Image src={shot} alt={alt} fill sizes="(max-width: 768px) 70vw, 280px" className={s.windowShotImage} /></div></div><span className={s.visualNumber}>0{i + 1}</span></div><h3>{title}</h3><p>{text}</p></article>)}
    </div>
    <div className={s.galleryControls}><button type="button" onClick={() => move(-1)} aria-label="Ver áreas anteriores"><ArrowLeft size={20} /></button><button type="button" onClick={() => move(1)} aria-label="Ver áreas siguientes"><ArrowRight size={20} /></button></div>
  </>;
}

import Image from 'next/image';
import Link from 'next/link';
import type { CSSProperties } from 'react';
import { ArrowDown, ArrowRight, Boxes, FlaskConical, ScanLine, ShieldCheck } from 'lucide-react';
import { getInstitutionConfig } from '@/shared/config/institution';
import { PublicLabDirectorySection } from './components/PublicLabDirectorySection';
import { AreaGallery } from './components/AreaGallery';
import { CampusMap } from './components/CampusMap';
import { PixelTransition } from './components/PixelTransition';
import { HeroStory } from './components/HeroStory';
import { LaptopShowcase } from './components/LaptopShowcase';
import { landingSans } from './fonts';
import { DEFAULT_LANDING_IMAGES, type LandingImages } from './media';
import s from './alike.module.css';

const questions = [
  ['¿Qué es UNSCH Labs?', 'Es el portal del Sistema de Gestión Integral de Laboratorios de la Universidad Nacional de San Cristóbal de Huamanga.'],
  ['¿Qué puedo consultar en el portal?', 'El directorio público permite consultar la información disponible de los laboratorios.'],
  ['¿Cómo accedo al sistema?', 'Selecciona Ingresar para acceder a la página de inicio de sesión.'],
  ['¿Cómo puedo solicitar ayuda?', 'Comunícate con el equipo mediante el correo institucional indicado en esta página.']
];

/** Patrón andino reemplazado: sobrescribe `--public-pattern` (globals.css) solo en la raíz del landing. */
function patternStyle(images: LandingImages): CSSProperties | undefined {
  const pattern = images['patron-andino'];
  return pattern.managed ? ({ '--public-pattern': `url("${pattern.src}")` } as CSSProperties) : undefined;
}

/** `images`: imágenes reemplazadas por el ADMIN (manifiesto de R2) con respaldo en public/brand/. */
export function LandingPage({ images = DEFAULT_LANDING_IMAGES }: { images?: LandingImages } = {}) {
  const config = getInstitutionConfig();
  const contact = 'mailto:' + config.contactEmail;
  const logo = images.logo;
  const hero = images.hero;
  const phone = images['captura-movil-incidencias'];
  return <div className={`${s.root} ${landingSans.variable}`} style={patternStyle(images)}>
    <a className={s.skip} href="#contenido">Saltar al contenido</a>
    <header className={s.header} data-story-header>
      <nav className={s.nav} aria-label="Navegación principal" data-story-pill>
        <div className={s.navGroup} data-story-pill><Link className={s.brand} href="/" aria-label="UNSCH Labs, inicio" data-story-logo><Image src={logo.src} unoptimized={logo.managed} alt="UNSCH Labs" width={120} height={40} priority /></Link><a href="#modulos" data-story-nav>Módulos</a><a href="#directorio-publico" data-story-nav>Directorio</a></div>
        <div className={s.navActions} data-story-nav><a href="#directorio-publico">Explorar</a><Link href="/login">Ingresar</Link></div>
      </nav>
    </header>
    <main id="contenido">
      <HeroStory>
      <section className={`${s.hero} ${s.stage}`}>
        <div className={s.storyPhoto} data-story-photo><Image className={s.heroImage} src={hero.src} unoptimized={hero.managed} alt="" fill priority sizes="100vw" /></div>
        <div className={s.heroShade} />
        <div className={s.storyTint} data-story-tint aria-hidden="true" />
        <div className={s.heroContent}><p className={s.heroEyebrow} data-story-item>Para quienes hacen posible aprender.</p><h1 data-story-item>Conoce, cuida y conecta tus laboratorios.</h1><p className={s.heroDescription} data-story-item>Una visión integral de los espacios, equipos y servicios que acompañan la enseñanza y la investigación en la UNSCH.</p><div className={s.heroActions} data-story-item><span>UNSCH Labs <span aria-hidden="true">/</span> Gestión de laboratorios</span><a href="#directorio-publico">Explorar el directorio <ArrowRight size={19} aria-hidden="true" /></a></div><small data-story-item>Universidad Nacional de San Cristóbal de Huamanga</small></div>
      </section>
      </HeroStory>
      <PixelTransition />
      <CampusMap />
      <section id="modulos" className={s.showcase}><LaptopShowcase images={images} /><p className={s.overline}>Un sistema, múltiples espacios</p><h2>Todo lo que un laboratorio necesita, en un solo lugar.</h2><AreaGallery images={images} /></section>
      <section id="gestion" className={`${s.panel} ${s.lightPanel}`}><div className={s.panelHeader}><span className={s.tag}>UNSCH Labs <b>Gestión</b></span><h2>Más que información.<br />Una visión de cada espacio.</h2><p>Conoce los recursos y procesos que apoyan el cuidado de los laboratorios universitarios.</p></div><div className={s.panelGrid}><div className={s.steps}><div><strong>Inventario y activos</strong><p>Trazabilidad de equipos, instrumental y bienes de laboratorio.</p></div><div><strong>Soporte y mantenimiento</strong><p>Seguimiento de incidencias y actividades de mantenimiento.</p></div><div><strong>Gestión académica</strong><p>Información para la gestión de los espacios de laboratorio.</p></div><div><strong>Reportes y calidad</strong><p>Información para el seguimiento y la toma de decisiones.</p></div></div><div className={s.deviceArt}><div className={s.phone}><div className={s.phoneScreen}><div className={s.phoneStatus} aria-hidden="true"><span>9:41</span><i className={s.phoneIsland} /><span className={s.phoneSignal}><b /><b /><b /><em /></span></div><div className={s.phoneShot}><Image src={phone.src} unoptimized={phone.managed} alt="Bandeja de incidencias del SGL en un teléfono, con indicadores de incidencias registradas, en atención y críticas" fill sizes="(max-width: 768px) 230px, 270px" className={s.phoneShotImage} /></div></div></div><a className={s.deviceChip} href="#directorio-publico"><span className={s.deviceChipIcon}><FlaskConical size={20} aria-hidden="true" /></span><span><strong>Un lugar para cada laboratorio.</strong><small>Explorar directorio <ArrowRight size={14} aria-hidden="true" /></small></span></a></div></div></section>
      <section className={`${s.panel} ${s.darkPanel}`}><div className={s.panelHeader}><span className={s.tag}>UNSCH Labs <b>Soporte</b></span><h2>Cuidar nuestros espacios<br />es avanzar juntos.</h2><p>La gestión de activos y el soporte acompañan la continuidad de las actividades en los laboratorios.</p></div><div className={s.panelGrid}><div className={s.supportArt}><ScanLine size={65} strokeWidth={1} aria-hidden="true" /><span>UNA VISIÓN CONECTADA</span><strong>Equipos, espacios<br />y personas.</strong></div><div className={s.steps}><div><strong>Identificar</strong><p>Información para conocer los bienes de cada laboratorio.</p></div><div><strong>Dar seguimiento</strong><p>Incidencias y mantenimiento como parte de la gestión.</p></div><div><strong>Consultar</strong><p>Accede al directorio público de laboratorios de la universidad.</p></div><a className={s.panelButton} href="#directorio-publico">Ver directorio <ArrowRight size={17} /></a></div></div></section>
      <section className={`${s.panel} ${s.growPanel}`}><div className={s.center}><span className={s.tag}>UNSCH Labs <b>Comunidad</b></span><h2>Información para<br />construir juntos.</h2><p>Explora los espacios de la universidad y descubre cómo se conectan sus áreas de gestión.</p></div><div className={s.infoGrid}><article><div><FlaskConical size={45} aria-hidden="true" /></div><h3>Laboratorios</h3><p>Consulta la información pública de los espacios disponibles.</p></article><article><div><Boxes size={45} aria-hidden="true" /></div><h3>Recursos</h3><p>Conoce las áreas que apoyan la gestión de los bienes universitarios.</p></article><article><div><ShieldCheck size={45} aria-hidden="true" /></div><h3>Comunidad</h3><p>Un punto de encuentro para el cuidado de nuestros laboratorios.</p></article></div></section>
      <PublicLabDirectorySection contactEmail={config.contactEmail} />
      <section id="preguntas" className={s.faq}><div><h2>Preguntas<br />frecuentes</h2><p>¿Necesitas ayuda?<br /><a href={contact}>Contacta con nosotros</a></p></div><div>{questions.map(([q,a])=><details key={q}><summary><span><ArrowDown size={16} /></span>{q}</summary><p>{a}</p></details>)}</div></section>
    </main>
    <footer className={s.footer}><div className={s.footerWord}>UNSCH<br /><span>Labs.</span></div><div className={s.footerNav}><div><span>Explorar</span><a href="#modulos">Módulos</a><a href="#directorio-publico">Directorio</a></div><div><span>Ayuda</span><a href="#preguntas">Preguntas frecuentes</a><a href={contact}>Contacto</a></div><div><span>Acceso</span><Link href="/login">Ingresar al sistema</Link></div></div><div className={s.footerBottom}><span>© {new Date().getFullYear()} UNSCH Labs</span><span>Universidad Nacional de San Cristóbal de Huamanga</span></div></footer>
  </div>;
}

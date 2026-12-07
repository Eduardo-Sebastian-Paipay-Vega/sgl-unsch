import { getInstitutionConfig } from '@/shared/config/institution';
import { Features } from './components/Features';
import { Faq } from './components/Faq';
import { Feedback } from './components/Feedback';
import { Footer } from './components/Footer';
import { Hero } from './components/Hero';
import { Manifesto } from './components/Manifesto';
import { Menubar } from './components/Menubar';
import { Impact } from './components/Impact';
import { PublicLabDirectorySection } from './components/PublicLabDirectorySection';
import { cx } from './components/primitives';
import { LANDING_BRAND } from './content';
import { landingMono, landingSans } from './fonts';
import s from './landing.module.css';

/**
 * Landing público "UNSCH Labs" + Directorio Público de Laboratorios (SCR-001 `/`).
 * Solo expone datos públicos agregados mediante `publicPortalAdapter` (@frontend-first-stub).
 * Los textos de identidad salen de la configuración white-label (getInstitutionConfig).
 */
export function LandingPage() {
  const config = getInstitutionConfig();
  const year = new Date().getFullYear();

  return (
    <div className={cx(s.root, landingSans.variable, landingMono.variable)}>
      <a href="#contenido" className={s.skip}>
        saltar al contenido
      </a>
      <Menubar brand={LANDING_BRAND} />
      <main id="contenido">
        <div className={s.stage}>
          <Hero brand={LANDING_BRAND} />
          <Features brandShort="labs" />
          <Manifesto />
          <Feedback facultyCount={10} />
          <Impact contactEmail={config.contactEmail} />
          <Faq />
          <Footer contactEmail={config.contactEmail} legalName={config.name} year={year} />
        </div>
        <PublicLabDirectorySection contactEmail={config.contactEmail} />
      </main>
    </div>
  );
}


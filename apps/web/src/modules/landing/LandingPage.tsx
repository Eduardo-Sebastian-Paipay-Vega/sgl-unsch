import { getInstitutionConfig } from '@/shared/config/institution';
import { Features } from './components/Features';
import { Faq } from './components/Faq';
import { Feedback } from './components/Feedback';
import { Footer } from './components/Footer';
import { Hero } from './components/Hero';
import { Manifesto } from './components/Manifesto';
import { Menubar } from './components/Menubar';
import { Pricing } from './components/Pricing';
import { cx } from './components/primitives';
import { LANDING_BRAND } from './content';
import { landingMono, landingSans } from './fonts';
import s from './landing.module.css';

/**
 * Landing público "UNSCH Labs". Solo frontend: no consume APIs, no persiste
 * datos y no define endpoints. Los textos de identidad salen de la
 * configuración white-label existente (getInstitutionConfig).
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
      <main id="contenido" className={s.stage}>
        <Hero brand={LANDING_BRAND} />
        <Features brandShort="labs" />
        <Manifesto />
        <Feedback facultyCount={10} />
        <Pricing contactEmail={config.contactEmail} />
        <Faq />
        <Footer contactEmail={config.contactEmail} legalName={config.name} year={year} />
      </main>
    </div>
  );
}

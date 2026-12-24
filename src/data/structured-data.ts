import { COMPANIES, COPY, LOCALES, PROFILE, type Lang } from './copy';
import { PROJECTS } from './projects';

export function profilePage(lang: Lang, site: URL) {
  const t = COPY[lang];
  const url = new URL(LOCALES[lang].path, site).href;
  const personId = new URL('/#person', site).href;

  return {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    '@id': url,
    url,
    name: t.title,
    description: t.description,
    inLanguage: LOCALES[lang].hreflang,
    mainEntity: {
      '@type': 'Person',
      '@id': personId,
      name: PROFILE.name,
      url: site.href,
      email: `mailto:${PROFILE.email}`,
      jobTitle: t.role,
      description: t.lead,
      worksFor: { '@type': 'Organization', name: COMPANIES.current.name, url: COMPANIES.current.href },
      knowsAbout: PROFILE.skills,
      knowsLanguage: ['pt-BR', 'en'],
      sameAs: PROFILE.accounts.map((account) => account.href),
    },
    hasPart: PROJECTS.map((project) => ({
      '@type': 'SoftwareApplication',
      name: project.name,
      description: project.summary[lang],
      applicationCategory: 'WebApplication',
      ...(project.links.length > 0 && { sameAs: project.links.map((link) => link.href) }),
      [project.relation]: { '@id': personId },
    })),
  };
}

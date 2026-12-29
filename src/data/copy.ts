export const LANGS = ['pt', 'en'] as const;
export type Lang = (typeof LANGS)[number];

export const LOCALES: Record<Lang, { path: string; hreflang: string; og: string }> = {
  pt: { path: '/', hreflang: 'pt-BR', og: 'pt_BR' },
  en: { path: '/en', hreflang: 'en', og: 'en_US' },
};

const LINKEDIN = 'https://www.linkedin.com/in/joaokhalaf/';

export const PROFILE = {
  name: 'João Khalaf',
  email: 'joaokhalaf.dev@gmail.com',
  accounts: [
    { label: 'GitHub', seal: 'github', href: 'https://github.com/joaokhalaf' },
    { label: 'LinkedIn', seal: 'linkedin', href: LINKEDIN },
    { label: 'X', seal: 'x', href: 'https://x.com/kh4lf_' },
  ],
  linkedin: LINKEDIN,
  twitter: '@kh4lf_',
  skills: [
    'TypeScript',
    'React',
    'Next.js',
    'Node.js',
    'PostgreSQL',
    'Docker',
    'Redis',
    'PHP',
    'Python',
    'CI/CD',
  ],
} as const;

export const COMPANIES = {
  current: { name: 'Método 12P', seal: 'metodo12p', href: 'https://metodo12p.com.br/' },
  previous: {
    name: 'Fitofórmula',
    seal: 'fitoformula',
    href: 'https://www.linkedin.com/company/fitoformula/',
  },
} as const;

const pt = {
  title: 'João Khalaf | Desenvolvedor full-stack',
  description:
    'Desenvolvedor full-stack na Método 12P. Faço sites e apps do começo ao fim. Aberto a freelas.',
  role: 'Desenvolvedor full-stack',
  roleAt: 'Desenvolvedor full-stack na',
  pitch: 'Faço sites e apps do começo ao fim.',
  place: 'Brasil',
  open: 'Aberto a freelas',
  now: 'hoje',
  before: 'antes',
  more: 'Mais no LinkedIn',
  contact: 'Entre em contato',
  copyEmail: 'Copiar e-mail',
  copied: 'E-mail copiado',
  tags: { 'open-source': 'open source', fork: 'fork open source' },
  sections: 'Seções',
  tabs: { inicio: 'Início', trabalho: 'Trabalho', projetos: 'Projetos', contato: 'Contato' },
  petDog: 'Fazer carinho no cachorro',
  throwBall: 'Jogar a bolinha',
  useDark: 'Usar tema escuro',
  useLight: 'Usar tema claro',
  switchLang: 'EN: switch to English',
};

export type Copy = typeof pt;
export type Tab = keyof Copy['tabs'];
export type Tag = keyof Copy['tags'];

const en: Copy = {
  title: 'João Khalaf | Full-stack developer',
  description:
    'Full-stack developer at Método 12P. I build sites and apps from start to finish. Open to freelance.',
  role: 'Full-stack developer',
  roleAt: 'Full-stack developer at',
  pitch: 'I build sites and apps from start to finish.',
  place: 'Brazil',
  open: 'Open to freelance',
  now: 'now',
  before: 'before',
  more: 'More on LinkedIn',
  contact: 'Get in touch',
  copyEmail: 'Copy email',
  copied: 'Email copied',
  tags: { 'open-source': 'open source', fork: 'open source fork' },
  sections: 'Sections',
  tabs: { inicio: 'Intro', trabalho: 'Work', projetos: 'Projects', contato: 'Contact' },
  petDog: 'Pet the dog',
  throwBall: 'Throw the ball',
  useDark: 'Use dark theme',
  useLight: 'Use light theme',
  switchLang: 'PT: mudar para português',
};

export const COPY: Record<Lang, Copy> = { pt, en };

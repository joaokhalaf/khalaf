export const LANGS = ['pt', 'en'] as const;
export type Lang = (typeof LANGS)[number];

export const LOCALES: Record<Lang, { path: string; hreflang: string; og: string }> = {
  pt: { path: '/', hreflang: 'pt-BR', og: 'pt_BR' },
  en: { path: '/en', hreflang: 'en', og: 'en_US' },
};

export const PROFILE = {
  name: 'João Khalaf',
  email: 'joaokhalaf.dev@gmail.com',
  accounts: [
    { label: 'GitHub', handle: '@joaokhalaf', href: 'https://github.com/joaokhalaf' },
    { label: 'LinkedIn', handle: 'joaokhalaf', href: 'https://www.linkedin.com/in/joaokhalaf/' },
    { label: 'X', handle: '@kh4lf_', href: 'https://x.com/kh4lf_' },
  ],
  twitter: '@kh4lf_',
  skills: ['TypeScript', 'React', 'Next.js', 'Node.js', 'PostgreSQL', 'Docker', 'Redis', 'PHP', 'Python', 'CI/CD'],
} as const;

export const COMPANIES = {
  current: { name: 'Método 12P', href: 'https://metodo12p.com.br/' },
  previous: { name: 'Fitofórmula', href: 'https://www.linkedin.com/company/fitoformula/' },
} as const;

const pt = {
  title: 'João Khalaf | Desenvolvedor full-stack',
  description:
    'Desenvolvedor full-stack no Brasil. Construo produtos web de ponta a ponta, da interface à infraestrutura. Aberto a vagas e freelas.',
  role: 'Desenvolvedor full-stack',
  lead: 'Desenvolvedor full-stack. Construo produtos web de ponta a ponta, da interface à infraestrutura.',
  currentJob: 'Hoje trabalho na',
  previousJob: 'Antes, passei pela',
  talk: 'Falar comigo',
  available: 'Aberto a vagas e freelas',
  projects: 'Projetos',
  contact: 'Tem uma vaga ou um projeto?',
  copyEmail: 'Copiar e-mail',
  copied: 'E-mail copiado',
  copyFailed: 'Não deu para copiar. Selecione o e-mail ao lado.',
  petDog: 'Fazer carinho no cachorro',
  useDark: 'Usar tema escuro',
  useLight: 'Usar tema claro',
  switchLang: 'Switch to English',
  reps: 'repetições',
  sets: 'Séries',
};

export type Copy = typeof pt;

const en: Copy = {
  title: 'João Khalaf | Full-stack developer',
  description:
    'Full-stack developer in Brazil. I build web products end to end, from the interface to the infrastructure. Open to jobs and freelance.',
  role: 'Full-stack developer',
  lead: 'Full-stack developer. I build web products end to end, from the interface to the infrastructure.',
  currentJob: 'I currently work at',
  previousJob: 'Before that, I was at',
  talk: 'Get in touch',
  available: 'Open to jobs and freelance',
  projects: 'Projects',
  contact: 'Have a role or a project?',
  copyEmail: 'Copy email',
  copied: 'Email copied',
  copyFailed: 'Could not copy. Select the email next to this.',
  petDog: 'Pet the dog',
  useDark: 'Use dark theme',
  useLight: 'Use light theme',
  switchLang: 'Mudar para português',
  reps: 'reps',
  sets: 'Sets',
};

export const COPY: Record<Lang, Copy> = { pt, en };

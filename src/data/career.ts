import type { Lang } from './copy';
import type { SealName } from './seals';

type Text = Record<Lang, string>;

interface Chapter {
  name: string;
  seal: SealName;
  href: string;
  period: Text;
  role: Text;
  note?: Text;
}

export const EMPLOYER = { name: 'Método 12P', seal: 'metodo12p', href: 'https://metodo12p.com.br/' } as const;
export const SCHOOL = { name: 'Fatec Rubens Lara', seal: 'fatec', href: 'https://fatecrl.edu.br/' } as const;

/** Newest first. */
export const CAREER: readonly Chapter[] = [
  {
    ...EMPLOYER,
    period: { pt: 'jun. 2026 – hoje', en: 'Jun 2026 – now' },
    role: { pt: 'Desenvolvedor full-stack', en: 'Full-stack developer' },
    note: {
      pt: 'Crio os sistemas de uma empresa que ajuda brasileiros a importar da China.',
      en: 'I build the systems of a company that helps Brazilians import from China.',
    },
  },
  {
    name: 'Fitofórmula',
    seal: 'fitoformula',
    href: 'https://www.linkedin.com/company/fitoformula/',
    period: { pt: 'dez. 2024 – jun. 2026', en: 'Dec 2024 – Jun 2026' },
    role: { pt: 'Desenvolvedor web', en: 'Web developer' },
    note: {
      pt: 'Entrei como estagiário de TI e passei a cuidar de três lojas virtuais.',
      en: 'I joined as an IT intern and went on to run three online stores.',
    },
  },
  {
    ...SCHOOL,
    period: { pt: '2023 – 2026', en: '2023 – 2026' },
    role: { pt: 'Tecnólogo em Sistemas para Internet', en: 'Technologist degree in Internet Systems' },
  },
];

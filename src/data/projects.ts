import type { ImageMetadata } from 'astro';
import agenda1 from '../assets/agenda-tech-1.webp';
import agenda2 from '../assets/agenda-tech-2.webp';
import agenda3 from '../assets/agenda-tech-3.webp';
import gamevote1 from '../assets/gamevote-1.webp';
import gamevote2 from '../assets/gamevote-2.webp';
import gamevote3 from '../assets/gamevote-3.webp';
import type { Lang } from './copy';

type Text = Record<Lang, string>;

interface Shot {
  image: ImageMetadata;
  alt: Text;
}

export interface Project {
  name: string;
  year: number;
  /** Shown next to the pointer while it is over the prints. */
  line: Text;
  /** Longer version for structured data. */
  summary: Text;
  tint: string;
  screens: { kind: 'gym-illustration' } | { kind: 'shots'; shots: readonly [Shot, Shot, Shot] };
  /** The print goes to the Site link when there is one. */
  links: readonly { label: 'Site' | 'GitHub'; href: string }[];
  relation: 'author' | 'contributor';
}

export const SCREENS_PER_PROJECT = 3;

export const PROJECTS: readonly Project[] = [
  {
    name: 'Periodic Gym',
    year: 2026,
    line: { pt: 'Treinos com visão computacional', en: 'Workouts with computer vision' },
    summary: {
      pt: 'PWA de acompanhamento de treinos com Next.js e PostgreSQL. Usa visão computacional, com MediaPipe e Gemini, para calcular ângulos do corpo e contar repetições em tempo real.',
      en: 'Workout tracking PWA built with Next.js and PostgreSQL. It uses computer vision, with MediaPipe and Gemini, to measure body angles and count reps in real time.',
    },
    tint: '#efe9dd',
    screens: { kind: 'gym-illustration' },
    links: [],
    relation: 'author',
  },
  {
    name: 'GameVote',
    year: 2025,
    line: { pt: 'Votação de jogos em tempo real', en: 'Real-time game voting' },
    summary: {
      pt: 'Votação de jogos em tempo real para comunidades da Twitch, com Next.js, TypeScript e Redis.',
      en: 'Real-time game voting for Twitch communities, built with Next.js, TypeScript and Redis.',
    },
    tint: '#08080c',
    screens: {
      kind: 'shots',
      shots: [
        {
          image: gamevote1,
          alt: { pt: 'Página inicial do GameVote', en: 'GameVote home page' },
        },
        {
          image: gamevote2,
          alt: { pt: 'Como funciona a votação no GameVote', en: 'How voting works on GameVote' },
        },
        {
          image: gamevote3,
          alt: { pt: 'Jogos mais votados no GameVote', en: 'Most voted games on GameVote' },
        },
      ],
    },
    links: [{ label: 'Site', href: 'https://www.gamevote.space/pt-BR' }],
    relation: 'author',
  },
  {
    name: 'Agenda Tech Brasil',
    year: 2025,
    line: { pt: 'Contribuição open source', en: 'Open source contribution' },
    summary: {
      pt: 'Agenda open source de eventos de tecnologia no Brasil. Contribuí corrigindo erros de hidratação no componente de eventos, em Next.js.',
      en: 'Open source calendar of tech events in Brazil. I contributed fixes for hydration errors in its Next.js event component.',
    },
    tint: '#f4f4f5',
    screens: {
      kind: 'shots',
      shots: [
        {
          image: agenda1,
          alt: { pt: 'Página inicial da Agenda Tech Brasil', en: 'Agenda Tech Brasil home page' },
        },
        {
          image: agenda2,
          alt: { pt: 'Eventos de janeiro na Agenda Tech Brasil', en: 'January events on Agenda Tech Brasil' },
        },
        {
          image: agenda3,
          alt: { pt: 'Eventos de fevereiro na Agenda Tech Brasil', en: 'February events on Agenda Tech Brasil' },
        },
      ],
    },
    links: [
      { label: 'GitHub', href: 'https://github.com/agenda-tech-brasil/agenda-tech-brasil-site' },
      { label: 'Site', href: 'https://agenda-tech-brasil-site.js.org/' },
    ],
    relation: 'contributor',
  },
];

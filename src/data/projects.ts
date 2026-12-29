import type { ImageMetadata } from 'astro';
import agendaDesk1 from '../assets/screens/agenda-d1.webp';
import agendaPhone1 from '../assets/screens/agenda-m1.webp';
import agendaPhone2 from '../assets/screens/agenda-m2.webp';
import bracketDesk1 from '../assets/screens/bracket-d1.webp';
import bracketPhone1 from '../assets/screens/bracket-m1.webp';
import bracketPhone2 from '../assets/screens/bracket-m2.webp';
import gameDesk1 from '../assets/screens/game-d1.webp';
import gamePhone1 from '../assets/screens/game-m1.webp';
import gamePhone2 from '../assets/screens/game-m2.webp';
import gymPhone1 from '../assets/screens/gym-m1.webp';
import gymPhone2 from '../assets/screens/gym-m2.webp';
import gymPhone3 from '../assets/screens/gym-m3.webp';
import gymPhone4 from '../assets/screens/gym-m4.webp';
import jacaDesk1 from '../assets/screens/jaca-d1.webp';
import jacaDesk2 from '../assets/screens/jaca-d2.webp';
import type { Lang, Tag } from './copy';
import type { SealName } from './seals';

export interface Shot {
  image: ImageMetadata;
  device: 'desk' | 'phone';
}

export interface Project {
  /** Also the seal of the project and the hash of its section. */
  id: Exclude<SealName, 'metodo12p'>;
  name: string;
  href?: string;
  tag?: Tag;
  /** From left to right. */
  shots: readonly Shot[];
  /** Colors painted behind the screens, from top to bottom. */
  backdrop: readonly [string, string, string, string];
  /** Only for structured data. */
  summary: Record<Lang, string>;
  relation: 'author' | 'contributor';
}

export const PROJECTS: readonly Project[] = [
  {
    id: 'bracket',
    name: 'bracket',
    href: 'https://simulator.joaokhalaf.dev',
    shots: [
      { image: bracketPhone1, device: 'phone' },
      { image: bracketDesk1, device: 'desk' },
      { image: bracketPhone2, device: 'phone' },
    ],
    backdrop: ['#1c1810', '#a87a08', '#ffd60a', '#fff2ae'],
    summary: {
      pt: 'Simulador de campeonatos de LoL e Valorant, grátis e sem cadastro.',
      en: 'Tournament simulator for LoL and Valorant, free and with no sign-up.',
    },
    relation: 'author',
  },
  {
    id: 'jaca',
    name: 'Jaca',
    href: 'https://github.com/joaokhalaf/t3code',
    tag: 'fork',
    shots: [
      { image: jacaDesk1, device: 'desk' },
      { image: jacaDesk2, device: 'desk' },
    ],
    backdrop: ['#14171d', '#33405a', '#7d8fae', '#d5deea'],
    summary: {
      pt: 'Fork não oficial e open source do T3 Code, um app para trabalhar com agentes de código.',
      en: 'Unofficial open source fork of T3 Code, an app for working with coding agents.',
    },
    relation: 'contributor',
  },
  {
    id: 'gamevote',
    name: 'GameVote',
    href: 'https://www.gamevote.space/pt-BR',
    shots: [
      { image: gamePhone1, device: 'phone' },
      { image: gameDesk1, device: 'desk' },
      { image: gamePhone2, device: 'phone' },
    ],
    backdrop: ['#2b1650', '#7b3fd0', '#e86aa6', '#ffc39a'],
    summary: {
      pt: 'Votação de jogos em tempo real para comunidades da Twitch, com Next.js, TypeScript e Redis.',
      en: 'Real-time game voting for Twitch communities, built with Next.js, TypeScript and Redis.',
    },
    relation: 'author',
  },
  {
    id: 'gym',
    name: 'Periodic Gym',
    shots: [
      { image: gymPhone1, device: 'phone' },
      { image: gymPhone2, device: 'phone' },
      { image: gymPhone3, device: 'phone' },
      { image: gymPhone4, device: 'phone' },
    ],
    backdrop: ['#5a1f2e', '#d2482c', '#ff9240', '#ffe0a0'],
    summary: {
      pt: 'PWA de acompanhamento de treinos com Next.js e PostgreSQL. Usa visão computacional, com MediaPipe e Gemini, para calcular ângulos do corpo e contar repetições em tempo real.',
      en: 'Workout tracking PWA built with Next.js and PostgreSQL. It uses computer vision, with MediaPipe and Gemini, to measure body angles and count reps in real time.',
    },
    relation: 'author',
  },
  {
    id: 'agenda',
    name: 'Agenda Tech Brasil',
    href: 'https://agenda-tech-brasil-site.js.org/',
    tag: 'open-source',
    shots: [
      { image: agendaPhone2, device: 'phone' },
      { image: agendaDesk1, device: 'desk' },
      { image: agendaPhone1, device: 'phone' },
    ],
    backdrop: ['#123f4a', '#2b8a86', '#9fd0a4', '#ffe2a4'],
    summary: {
      pt: 'Agenda open source de eventos de tecnologia no Brasil. Contribuí corrigindo erros de hidratação no componente de eventos, em Next.js.',
      en: 'Open source calendar of tech events in Brazil. I contributed fixes for hydration errors in its Next.js event component.',
    },
    relation: 'contributor',
  },
];

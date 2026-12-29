import type { Tab } from './copy';
import { PROJECTS, type Project } from './projects';

export interface Section {
  /** Hash of the section. */
  id: string;
  tab: Tab;
  /** Season the page is in: 0 spring, 1 summer, 2 autumn, 3 winter. */
  season: number;
  project?: Project;
}

/** Projects share the autumn, so the light barely changes between them. */
const AUTUMN = { from: 1.86, to: 2.16 };

const projects = PROJECTS.map((project, i): Section => ({
  id: i === 0 ? 'projetos' : project.id,
  tab: 'projetos',
  season: AUTUMN.from + ((AUTUMN.to - AUTUMN.from) * i) / Math.max(1, PROJECTS.length - 1),
  project,
}));

export const SECTIONS: readonly Section[] = [
  { id: 'inicio', tab: 'inicio', season: 0 },
  { id: 'trabalho', tab: 'trabalho', season: 1 },
  ...projects,
  { id: 'contato', tab: 'contato', season: 3 },
];

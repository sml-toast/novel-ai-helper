/**全局写作状态管理 - Zustand store**/

import { create } from 'zustand';
import type { Project, Chapter, Character } from '@/lib/api-client';

interface AppState {
  currentProject: Project | null;
  setCurrentProject: (p: Project | null) => void;
  chapters: Chapter[];
  setChapters: (c: Chapter[]) => void;
  characters: Character[];
  setCharacters: (c: Character[]) => void;
  currentChapterId: number | null;
  setCurrentChapterId: (id: number | null) => void;
}

export const useAppStore = create<AppState>((set) => ({
  currentProject: null,
  setCurrentProject: (p) => set({ currentProject: p }),
  chapters: [],
  setChapters: (c) => set({ chapters: c }),
  characters: [],
  setCharacters: (c) => set({ characters: c }),
  currentChapterId: null,
  setCurrentChapterId: (id) => set({ currentChapterId: id }),
}));

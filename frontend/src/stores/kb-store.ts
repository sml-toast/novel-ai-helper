/**知识库状态管理**/

import { create } from 'zustand';
import type { KnowledgeItem } from '@/lib/api-client';

interface KBState {
  items: KnowledgeItem[];
  setItems: (items: KnowledgeItem[]) => void;
  addItem: (item: KnowledgeItem) => void;
  removeItem: (id: number) => void;
  categories: string[];
  setCategories: (cats: string[]) => void;
}

export const useKBStore = create<KBState>((set) => ({
  items: [],
  setItems: (items) => set({ items }),
  addItem: (item) =>
    set((state) => ({ items: [...state.items, item] })),
  removeItem: (id) =>
    set((state) => ({ items: state.items.filter((i) => i.id !== id) })),
  categories: [],
  setCategories: (cats) => set({ categories: cats }),
}));

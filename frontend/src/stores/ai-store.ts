/**AI助手状态管理 - 聊天历史+流式输出**/

import { create } from 'zustand';

export interface AIMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
}

interface AIState {
  messages: AIMessage[];
  appendMessage: (msg: AIMessage) => void;
  clearMessages: () => void;
  streamingContent: string;
  setStreamingContent: (c: string) => void;
  isStreaming: boolean;
  setIsStreaming: (s: boolean) => void;
}

export const useAIStore = create<AIState>((set) => ({
  messages: [],
  appendMessage: (msg) =>
    set((state) => ({ messages: [...state.messages, msg] })),
  clearMessages: () => set({ messages: [] }),
  streamingContent: '',
  setStreamingContent: (c) => set({ streamingContent: c }),
  isStreaming: false,
  setIsStreaming: (s) => set({ isStreaming: s }),
}));

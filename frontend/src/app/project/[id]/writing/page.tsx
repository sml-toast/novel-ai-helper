/**写作页面 - 编辑器 + AI助手侧边栏**/

'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import NovelEditor from '@/components/editor/novel-editor';
import { getChapters, createChapter, updateChapter, aiIdeation, aiChat, type Chapter, type AIResponse } from '@/lib/api-client';
import { useAppStore } from '@/stores/app-store';
import { useAIStore } from '@/stores/ai-store';
import {
  Send, Sparkles, BookOpen, Plus, ChevronRight, ChevronLeft,
  MessageSquare, AlertTriangle, X,
} from 'lucide-react';
import { PenLine, Wand2, CheckCircle2, Lightbulb } from 'lucide-react';

export default function WritingPage() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const projectId = parseInt(params.id);
  const router = useRouter();
  const currentChapterId = searchParams.get('chapter');
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [currentChapter, setCurrentChapter] = useState<Chapter | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [saving, setSaving] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [aiInput, setAiInput] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMode, setAiMode] = useState<'chat' | 'ideate'>('chat');
  const [aiResult, setAiResult] = useState<string>('');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const { appendMessage, messages, clearMessages } = useAIStore();

  // Load chapters and current chapter
  useEffect(() => {
    getChapters(projectId)
      .then(setChapters)
      .catch((e) => setLoadError(e instanceof Error ? e.message : '加载章节失败'));
  }, [projectId]);

  useEffect(() => {
    if (currentChapterId) {
      const ch = chapters.find(c => c.id === parseInt(currentChapterId));
      if (ch) {
        setCurrentChapter(ch);
        setTitle(ch.title);
        setContent(ch.content || '');
        setLoadError(null);
      }
    }
  }, [currentChapterId, chapters]);

  async function handleSave() {
    setSaving(true);
    setSaveError(null);
    try {
      if (currentChapter) {
        await updateChapter(currentChapter.id, { title, content });
      } else {
        const ch = await createChapter(projectId, { title, content });
        setChapters(prev => [...prev, ch]);
        setCurrentChapter(ch);
        router.replace(`/project/${projectId}/writing?chapter=${ch.id}`);
      }
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : '保存失败');
    } finally {
      setSaving(false);
    }
  }

  async function handleNewChapter() {
    const ch = await createChapter(projectId, { title: `新章节`, content: '' });
    setChapters(prev => [...prev, ch]);
    setCurrentChapter(ch);
    setTitle('新章节');
    setContent('');
    router.replace(`/project/${projectId}/writing?chapter=${ch.id}`);
  }

  async function handleAIAction() {
    if (!aiInput.trim()) return;
    setAiLoading(true);
    setAiError(null);
    try {
      let result: AIResponse;
      if (aiMode === 'chat') {
        result = await aiChat(projectId, aiInput, currentChapter?.id);
      } else {
        result = await aiIdeation(projectId, aiInput);
      }
      setAiResult(result.content);
      appendMessage({ role: 'user', content: aiInput, timestamp: Date.now() });
      appendMessage({ role: 'assistant', content: result.content, timestamp: Date.now() });
      setAiInput('');
    } catch (e) {
      setAiError(e instanceof Error ? e.message : 'AI请求失败');
    } finally {
      setAiLoading(false);
    }
  }

  async function handleAIPrompt(prompt: string) {
    setAiLoading(true);
    setAiError(null);
    try {
      const result = await aiIdeation(projectId, prompt, 'idea');
      setAiResult(result.content);
    } catch (e) {
      setAiError(e instanceof Error ? e.message : 'AI请求失败');
    } finally {
      setAiLoading(false);
    }
  }

  return (
    <div className="flex h-full">
      {/* Editor area */}
      <div className={`flex-1 flex flex-col transition-all duration-300 ${sidebarOpen ? 'mr-0' : ''}`}>
        {/* Top bar */}
        <div className="flex items-center justify-between p-3 border-b bg-card">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={handleNewChapter}>
              <Plus className="h-4 w-4 mr-1" />
              新章节
            </Button>
            <span className="text-sm text-muted-foreground">|</span>
            <select
              value={currentChapter?.id || ''}
              onChange={(e) => {
                const ch = chapters.find(c => c.id === parseInt(e.target.value));
                if (ch) {
                  setCurrentChapter(ch);
                  setTitle(ch.title);
                  setContent(ch.content || '');
                  router.replace(`/project/${projectId}/writing?chapter=${ch.id}`);
                }
              }}
              className="bg-transparent text-sm border rounded px-2 py-1"
            >
              <option value="">选择章节...</option>
              {chapters.map(ch => (
                <option key={ch.id} value={ch.id}>{ch.title}</option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setSidebarOpen(!sidebarOpen)}>
              {sidebarOpen ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
              AI助手
            </Button>
            <Button variant="outline" size="sm" onClick={handleSave} disabled={saving}>
              {saving ? '保存中...' : '保存'}
            </Button>
          </div>
        </div>

        {/* Error banners */}
        {loadError && (
          <div className="mx-3 mt-3 p-3 bg-destructive/10 border border-destructive/20 rounded-lg text-sm text-destructive flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{loadError}</span>
            <Button variant="ghost" size="sm" className="ml-auto h-6 px-2 text-destructive" onClick={() => setLoadError(null)}>
              <X className="h-3 w-3" />
            </Button>
          </div>
        )}
        {saveError && (
          <div className="mx-3 mt-3 p-3 bg-destructive/10 border border-destructive/20 rounded-lg text-sm text-destructive flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{saveError}</span>
            <Button variant="ghost" size="sm" className="ml-auto h-6 px-2 text-destructive" onClick={() => setSaveError(null)}>
              <X className="h-3 w-3" />
            </Button>
          </div>
        )}

        {/* Editor */}
        <div className="flex-1 overflow-auto">
          <NovelEditor
            value={content}
            onChange={setContent}
            title={title}
            placeholder="开始写作你的故事..."
            onSave={handleSave}
            wordCount={content.length}
          />
        </div>
      </div>

      {/* AI Sidebar */}
      {sidebarOpen && (
        <div className="w-80 border-l bg-card/50 flex flex-col">
          {/* Mode toggle */}
          <div className="p-3 border-b flex gap-2">
            <Button
              variant={aiMode === 'chat' ? 'default' : 'outline'}
              size="sm"
              className="flex-1"
              onClick={() => setAiMode('chat')}
            >
              <MessageSquare className="h-3 w-3 mr-1" />
              对话
            </Button>
            <Button
              variant={aiMode === 'ideate' ? 'default' : 'outline'}
              size="sm"
              className="flex-1"
              onClick={() => setAiMode('ideate')}
            >
              <Sparkles className="h-3 w-3 mr-1" />
              构思
            </Button>
          </div>

          {/* Quick prompts */}
          <div className="p-3 border-b">
            <p className="text-xs text-muted-foreground mb-2">快捷提示：</p>
            <div className="flex flex-wrap gap-1">
              {[
                { label: '续写', icon: PenLine, prompt: '帮我续写这个章节' },
                { label: '润色', icon: Wand2, prompt: '请润色这段文字' },
                { label: '检查', icon: CheckCircle2, prompt: '检查是否有逻辑冲突' },
                { label: '建议', icon: Lightbulb, prompt: '给出改进建议' },
              ].map(p => {
                const Icon = p.icon;
                return (
                  <Button
                    key={p.label}
                    variant="outline"
                    size="sm"
                    className="text-xs"
                    onClick={() => handleAIPrompt(p.prompt)}
                  >
                    <Icon className="h-3 w-3 mr-1" />
                    {p.label}
                  </Button>
                );
              })}
            </div>
          </div>

          {/* Chat / Result area */}
          <div className="flex-1 overflow-auto p-3 space-y-3">
            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[90%] rounded-lg p-3 text-sm ${
                  msg.role === 'user'
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted'
                }`}>
                  {msg.content}
                </div>
              </div>
            ))}
            {aiResult && !messages.some(m => m.content === aiResult) && (
              <div className="text-sm bg-muted p-3 rounded-lg whitespace-pre-wrap">
                {aiResult}
              </div>
            )}
            {aiLoading && (
              <div className="text-sm text-muted-foreground animate-pulse">AI思考中...</div>
            )}
          </div>

          {/* Input */}
          <div className="p-3 border-t">
            <div className="flex gap-2">
              <Input
                placeholder={aiMode === 'chat' ? '与AI对话...' : '输入构思提示...'}
                value={aiInput}
                onChange={(e) => setAiInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleAIAction()}
              />
              <Button size="icon" onClick={handleAIAction} disabled={aiLoading}>
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


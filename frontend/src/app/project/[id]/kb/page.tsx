/**知识库页面 - 全局+项目级知识条目管理**/

'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { getKnowledge, createKnowledge, updateKnowledge, deleteKnowledge, type KnowledgeItem } from '@/lib/api-client';
import { Library, Plus, Edit2, Trash2, X, Search } from 'lucide-react';

const CATEGORIES = [
  { value: 'character', label: '角色' },
  { value: 'location', label: '地点' },
  { value: 'plot', label: '情节' },
  { value: 'style_guide', label: '风格指南' },
  { value: 'grammar', label: '语法' },
  { value: 'world_building', label: '世界观' },
  { value: 'other', label: '其他' },
];

export default function KnowledgeBasePage() {
  const params = useParams<{ id: string }>();
  const projectId = parseInt(params.id);
  const [items, setItems] = useState<KnowledgeItem[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [filter, setFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [form, setForm] = useState({ title: '', content: '', category: 'other', tags: '', project_id: projectId });

  useEffect(() => {
    getKnowledge(projectId).then(setItems).catch(() => {});
  }, [projectId]);

  function resetForm() {
    setForm({ title: '', content: '', category: 'other', tags: '', project_id: projectId });
    setShowForm(false);
    setEditingId(null);
  }

  async function handleSubmit() {
    if (!form.title.trim() || !form.content.trim()) return;
    if (editingId) {
      await updateKnowledge(editingId, { title: form.title, content: form.content, category: form.category, tags: form.tags });
      setItems(prev => prev.map(i => i.id === editingId ? { ...i, ...form } : i));
    } else {
      const item = await createKnowledge(form);
      setItems(prev => [item, ...prev]);
    }
    resetForm();
  }

  async function handleDelete(id: number) {
    await deleteKnowledge(id);
    setItems(prev => prev.filter(i => i.id !== id));
  }

  function startEdit(item: KnowledgeItem) {
    setForm({ title: item.title, content: item.content, category: item.category, tags: item.tags || '', project_id: item.project_id ?? projectId });
    setEditingId(item.id);
    setShowForm(true);
  }

  const filtered = items.filter(item => {
    if (filter !== 'all' && item.category !== filter) return false;
    if (searchQuery && !item.title.toLowerCase().includes(searchQuery.toLowerCase()) && !item.content.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="p-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Library className="h-6 w-6 text-primary" />
          知识库
        </h1>
        <Button size="sm" onClick={() => setShowForm(true)}>
          <Plus className="h-4 w-4 mr-1" />
          新建条目
        </Button>
      </div>

      {/* Filters */}
      <div className="flex gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="搜索知识库..."
            className="pl-9"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
          />
        </div>
        <select
          className="h-10 rounded-md border bg-background px-3 py-2 text-sm"
          value={filter}
          onChange={e => setFilter(e.target.value)}
        >
          <option value="all">全部类别</option>
          {CATEGORIES.map(c => (
            <option key={c.value} value={c.value}>{c.label}</option>
          ))}
        </select>
      </div>

      {/* Form */}
      {showForm && (
        <Card className="mb-6">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>{editingId ? '编辑条目' : '新建条目'}</CardTitle>
            <Button variant="ghost" size="icon" onClick={resetForm}>
              <X className="h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input placeholder="标题" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
            <div className="flex gap-3">
              <select
                className="h-10 rounded-md border bg-background px-3 py-2 text-sm flex-1"
                value={form.category}
                onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
              >
                {CATEGORIES.map(c => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
              <Input
                placeholder="标签（逗号分隔）"
                className="flex-1"
                value={form.tags}
                onChange={e => setForm(f => ({ ...f, tags: e.target.value }))}
              />
            </div>
            <Textarea
              placeholder="内容..."
              value={form.content}
              onChange={e => setForm(f => ({ ...f, content: e.target.value }))}
              rows={6}
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={resetForm}>取消</Button>
              <Button onClick={handleSubmit} disabled={!form.title.trim() || !form.content.trim()}>保存</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Items */}
      {filtered.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-12 text-center">
            <Library className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
            <p className="text-muted-foreground">还没有知识条目</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map(item => (
            <Card key={item.id} className="hover:bg-accent/30 transition-colors">
              <CardContent className="p-4 flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-medium">{item.title}</h3>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                      {CATEGORIES.find(c => c.value === item.category)?.label || item.category}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground line-clamp-2">{item.content}</p>
                  {item.tags && (
                    <div className="flex gap-1 mt-2">
                      {item.tags.split(',').map((tag, i) => tag.trim() && (
                        <span key={i} className="text-xs px-1.5 py-0.5 rounded bg-muted text-muted-foreground">{tag.trim()}</span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex gap-1 ml-3">
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => startEdit(item)}>
                    <Edit2 className="h-3 w-3" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleDelete(item.id)}>
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

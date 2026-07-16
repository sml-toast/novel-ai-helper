/**角色管理页面**/

'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { getCharacters, createCharacter, updateCharacter, deleteCharacter, type Character } from '@/lib/api-client';
import { Users, Plus, Edit2, Trash2, X, Sparkles } from 'lucide-react';
import { useAIStore } from '@/stores/ai-store';

export default function CharactersPage() {
  const params = useParams<{ id: string }>();
  const projectId = parseInt(params.id);
  const [characters, setCharacters] = useState<Character[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState({
    name: '', role: 'supporting', gender: '', age: '',
    appearance: '', personality: '', background: '', relationships: '', notes: '',
  });
  const [aiGenerating, setAiGenerating] = useState(false);

  useEffect(() => {
    getCharacters(projectId).then(setCharacters).catch(() => {});
  }, [projectId]);

  function resetForm() {
    setForm({ name: '', role: 'supporting', gender: '', age: '', appearance: '', personality: '', background: '', relationships: '', notes: '' });
    setShowForm(false);
    setEditingId(null);
  }

  async function handleSubmit() {
    if (!form.name.trim()) return;
    if (editingId) {
      await updateCharacter(editingId, form);
      setCharacters(prev => prev.map(c => c.id === editingId ? { ...c, ...form } : c));
    } else {
      const c = await createCharacter(projectId, form);
      setCharacters(prev => [...prev, c]);
    }
    resetForm();
  }

  async function handleDelete(id: number) {
    await deleteCharacter(id);
    setCharacters(prev => prev.filter(c => c.id !== id));
  }

  function startEdit(c: Character) {
    setForm({ name: c.name, role: c.role, gender: c.gender || '', age: c.age || '', appearance: c.appearance || '', personality: c.personality || '', background: c.background || '', relationships: c.relationships || '', notes: c.notes || '' });
    setEditingId(c.id);
    setShowForm(true);
  }

  // AI character generation
  async function generateCharacter(role: string) {
    setAiGenerating(true);
    try {
      const { aiIdeation } = await import('@/lib/api-client');
      const result = await aiIdeation(projectId, `生成一个${role}角色设定，包括姓名、外貌、性格、背景故事`, 'character_design');
      setForm(prev => ({
        ...prev,
        name: '新角色',
        role,
        personality: result.content.slice(0, 200),
      }));
      setShowForm(true);
    } catch {
      // ignore
    } finally {
      setAiGenerating(false);
    }
  }

  return (
    <div className="p-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Users className="h-6 w-6 text-primary" />
          角色管理
        </h1>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => generateCharacter('主角')}>
            <Sparkles className="h-4 w-4 mr-1" />
            AI生成主角
          </Button>
          <Button variant="outline" size="sm" onClick={() => generateCharacter('反派')}>
            <Sparkles className="h-4 w-4 mr-1" />
            AI生成反派
          </Button>
          <Button size="sm" onClick={() => setShowForm(true)}>
            <Plus className="h-4 w-4 mr-1" />
            新建角色
          </Button>
        </div>
      </div>

      {/* Form */}
      {showForm && (
        <Card className="mb-6">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>{editingId ? '编辑角色' : '新建角色'}</CardTitle>
            <Button variant="ghost" size="icon" onClick={resetForm}>
              <X className="h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Input placeholder="角色名称" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              <select
                className="h-10 rounded-md border bg-background px-3 py-2 text-sm"
                value={form.role}
                onChange={e => setForm(f => ({ ...f, role: e.target.value }))}
              >
                <option value="protagonist">主角</option>
                <option value="antagonist">反派</option>
                <option value="supporting">配角</option>
                <option value="minor">次要角色</option>
              </select>
              <Input placeholder="性别" value={form.gender} onChange={e => setForm(f => ({ ...f, gender: e.target.value }))} />
              <Input placeholder="年龄" value={form.age} onChange={e => setForm(f => ({ ...f, age: e.target.value }))} />
            </div>
            <Textarea placeholder="外貌描述" value={form.appearance} onChange={e => setForm(f => ({ ...f, appearance: e.target.value }))} rows={2} />
            <Textarea placeholder="性格特征" value={form.personality} onChange={e => setForm(f => ({ ...f, personality: e.target.value }))} rows={2} />
            <Textarea placeholder="背景故事" value={form.background} onChange={e => setForm(f => ({ ...f, background: e.target.value }))} rows={3} />
            <Textarea placeholder="与其他角色的关系" value={form.relationships} onChange={e => setForm(f => ({ ...f, relationships: e.target.value }))} rows={2} />
            <Textarea placeholder="备注" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2} />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={resetForm}>取消</Button>
              <Button onClick={handleSubmit} disabled={!form.name.trim()}>保存</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Character list */}
      {characters.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-12 text-center">
            <Users className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
            <p className="text-muted-foreground mb-4">还没有角色，开始创建吧</p>
            <Button onClick={() => setShowForm(true)}>
              <Plus className="h-4 w-4 mr-1" />
              添加第一个角色
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {characters.map(c => (
            <Card key={c.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-5">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <h3 className="font-semibold">{c.name}</h3>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      c.role === 'protagonist' ? 'bg-green-100 text-green-800' :
                      c.role === 'antagonist' ? 'bg-red-100 text-red-800' :
                      'bg-blue-100 text-blue-800'
                    }`}>
                      {c.role === 'protagonist' ? '主角' : c.role === 'antagonist' ? '反派' : c.role === 'supporting' ? '配角' : '次要'}
                    </span>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => startEdit(c)}>
                      <Edit2 className="h-3 w-3" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleDelete(c.id)}>
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
                {c.personality && (
                  <p className="text-sm text-muted-foreground line-clamp-2 mt-2">{c.personality}</p>
                )}
                {c.relationships && (
                  <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{c.relationships}</p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

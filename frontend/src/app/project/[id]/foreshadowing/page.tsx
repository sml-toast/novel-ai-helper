/**伏笔管理页面**/

'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { getForeshadowings, createForeshadowing, updateForeshadowing, deleteForeshadowing, type Foreshadowing } from '@/lib/api-client';
import { Plus, Edit2, Trash2, X, Eye, Flag, Clock, AlertCircle } from 'lucide-react';

const CATEGORIES = [
  { value: 'plot', label: '情节' },
  { value: 'character', label: '角色' },
  { value: 'object', label: '物品/道具' },
  { value: 'setting', label: '世界观/设定' },
  { value: 'dialogue', label: '对话/台词' },
];

const SEVERITIES = [
  { value: 'subtle', label: '隐晦', icon: Eye },
  { value: 'normal', label: '正常', icon: Flag },
  { value: 'obvious', label: '明显', icon: AlertCircle },
];

const STATUS_LABELS: Record<string, {label: string, icon: any, className: string}> = {
  pending: { label: '待回收', icon: Clock, className: 'bg-yellow-100 text-yellow-800' },
  resolved: { label: '已回收', icon: Flag, className: 'bg-green-100 text-green-800' },
  abandoned: { label: '已放弃', icon: AlertCircle, className: 'bg-red-100 text-red-800' },
};

export default function ForeshadowingPage() {
  const params = useParams<{ id: string }>();
  const projectId = parseInt(params.id);
  const [items, setItems] = useState<Foreshadowing[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [form, setForm] = useState({
    title: '', description: '', hint_detail: '', target_detail: '',
    category: 'plot', severity: 'normal', chapter_id: '', status: 'pending',
    resolved_chapter_id: '', resolved_note: '',
  });

  useEffect(() => {
    loadItems();
  }, [projectId, filterStatus, filterCategory]);

  async function loadItems() {
    try {
      const data = await getForeshadowings(projectId, filterStatus !== 'all' ? filterStatus : undefined, filterCategory !== 'all' ? filterCategory : undefined);
      setItems(data);
    } catch {}
  }

  function resetForm() {
    setForm({ title: '', description: '', hint_detail: '', target_detail: '', category: 'plot', severity: 'normal', chapter_id: '', status: 'pending', resolved_chapter_id: '', resolved_note: '' });
    setShowForm(false);
    setEditingId(null);
  }

  async function handleSubmit() {
    if (!form.title.trim()) return;
    try {
      const payload = {
        title: form.title,
        description: form.description,
        hint_detail: form.hint_detail,
        target_detail: form.target_detail,
        category: form.category,
        severity: form.severity,
        chapter_id: form.chapter_id ? parseInt(form.chapter_id) : undefined,
        status: form.status,
        resolved_chapter_id: form.resolved_chapter_id ? parseInt(form.resolved_chapter_id) : undefined,
        resolved_note: form.resolved_note,
      };
      if (editingId) {
        await updateForeshadowing(editingId, payload);
        loadItems();
      } else {
        const f = await createForeshadowing(projectId, payload);
        setItems(prev => [f, ...prev]);
      }
      resetForm();
    } catch {}
  }

  async function handleDelete(id: number) {
    await deleteForeshadowing(id);
    setItems(prev => prev.filter(f => f.id !== id));
  }

  function startEdit(f: Foreshadowing) {
    setForm({
      title: f.title, description: f.description, hint_detail: f.hint_detail,
      target_detail: f.target_detail, category: f.category, severity: f.severity,
      chapter_id: String(f.chapter_id || ''), status: f.status,
      resolved_chapter_id: String(f.resolved_chapter_id || ''), resolved_note: f.resolved_note,
    });
    setEditingId(f.id);
    setShowForm(true);
  }

  const statusConfig = STATUS_LABELS[form.status] || STATUS_LABELS.pending;

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Flag className="h-6 w-6 text-primary" />
          伏笔管理
        </h1>
        <Button onClick={() => { resetForm(); setShowForm(true); }}>
          <Plus className="h-4 w-4 mr-1" />
          新建伏笔
        </Button>
      </div>

      {/* Filters */}
      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="flex gap-4 flex-wrap">
            <select
              className="h-10 rounded-md border bg-background px-3 py-2 text-sm"
              value={filterStatus}
              onChange={e => setFilterStatus(e.target.value)}
            >
              <option value="all">全部状态</option>
              <option value="pending">待回收</option>
              <option value="resolved">已回收</option>
              <option value="abandoned">已放弃</option>
            </select>
            <select
              className="h-10 rounded-md border bg-background px-3 py-2 text-sm"
              value={filterCategory}
              onChange={e => setFilterCategory(e.target.value)}
            >
              <option value="all">全部类别</option>
              {CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Form */}
      {showForm && (
        <Card className="mb-6">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>{editingId ? '编辑伏笔' : '新建伏笔'}</CardTitle>
            <Button variant="ghost" size="icon" onClick={resetForm}>
              <X className="h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent className="space-y-4 max-w-2xl">
            <Input placeholder="伏笔标题" value={form.title} onChange={e => setForm(f => ({...f, title: e.target.value}))} />
            <Textarea placeholder="伏笔描述" value={form.description} onChange={e => setForm(f => ({...f, description: e.target.value}))} rows={2} />
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium">类别</Label>
                <select className="h-10 rounded-md border bg-background px-3 py-2 text-sm w-full"
                  value={form.category} onChange={e => setForm(f => ({...f, category: e.target.value}))}>
                  {CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
              </div>
              <div>
                <Label className="text-sm font-medium">明显度</Label>
                <select className="h-10 rounded-md border bg-background px-3 py-2 text-sm w-full"
                  value={form.severity} onChange={e => setForm(f => ({...f, severity: e.target.value}))}>
                  {SEVERITIES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
              </div>
            </div>
            <Textarea placeholder="埋设细节（哪一章、哪句话）" value={form.hint_detail} onChange={e => setForm(f => ({...f, hint_detail: e.target.value}))} rows={2} />
            <Textarea placeholder="预期回收方向" value={form.target_detail} onChange={e => setForm(f => ({...f, target_detail: e.target.value}))} rows={2} />
            <div className="grid grid-cols-2 gap-4">
              <Input placeholder="埋设章节 ID" type="number"
                value={form.chapter_id} onChange={e => setForm(f => ({...f, chapter_id: e.target.value}))} />
              <Input placeholder="回收章节 ID" type="number"
                value={form.resolved_chapter_id} onChange={e => setForm(f => ({...f, resolved_chapter_id: e.target.value}))} />
            </div>
            <Textarea placeholder="回收说明" value={form.resolved_note} onChange={e => setForm(f => ({...f, resolved_note: e.target.value}))} rows={2} />
            <div className="flex items-center gap-3 pt-2">
              <Label className="text-sm font-medium">状态</Label>
              <select className="h-10 rounded-md border bg-background px-3 py-2 text-sm w-40"
                value={form.status} onChange={e => setForm(f => ({...f, status: e.target.value}))}>
                <option value="pending">待回收</option>
                <option value="resolved">已回收</option>
                <option value="abandoned">已放弃</option>
              </select>
              <StatusBadge status={form.status} />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={resetForm}>取消</Button>
              <Button onClick={handleSubmit} disabled={!form.title.trim()}>
                {editingId ? '保存' : '创建'}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* List */}
      {items.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-12 text-center">
            <Flag className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
            <p className="text-muted-foreground mb-4">还没有伏笔，开始创建吧</p>
            <Button onClick={() => { resetForm(); setShowForm(true); }}>
              <Plus className="h-4 w-4 mr-1" />
              添加第一个伏笔
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {items.map(f => {
            const s = STATUS_LABELS[f.status] || STATUS_LABELS.pending;
            const StatusIcon = s.icon;
            return (
              <Card key={f.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold">{f.title}</h3>
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${s.className}`}>
                        <StatusIcon className="h-3 w-3" />
                        {s.label}
                      </span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">
                        {CATEGORIES.find(c => c.value === f.category)?.label || f.category}
                      </span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-purple-100 text-purple-800">
                        {SEVERITIES.find(sev => sev.value === f.severity)?.label || f.severity}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground line-clamp-2">{f.description}</p>
                    <div className="flex gap-4 text-xs text-muted-foreground mt-2">
                      {f.hint_detail && <span>📍 埋设: {f.hint_detail.slice(0, 40)}...</span>}
                      {f.target_detail && <span>🎯 回收: {f.target_detail.slice(0, 40)}...</span>}
                      {f.chapter_id && <span>📖 章节: {f.chapter_id}</span>}
                      {f.resolved_chapter_id && <span>✅ 回收章节: {f.resolved_chapter_id}</span>}
                    </div>
                  </div>
                  <div className="flex gap-1 md:ml-4">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => startEdit(f)} title="编辑">
                      <Edit2 className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(f.id)} title="删除">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const s = STATUS_LABELS[status] || STATUS_LABELS.pending;
  const StatusIcon = s.icon;
  return (
    <StatusIcon icon={StatusIcon} className={s.className}>
      {s.label}
    </StatusIcon>
  );
}

function StatusIcon({ icon: Icon, className, children }: { icon: any; className: string; children: React.ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${className}`}>
      <Icon className="h-3 w-3" />
      {children}
    </span>
  );
}
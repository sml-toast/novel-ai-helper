/**发布管理页面 - 平台推送、定时发布**/

'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { getChapters, getSchedules, listPlatforms, createSchedule, type Chapter, type PublishSchedule } from '@/lib/api-client';
import { Share2, Calendar, Plus, CheckCircle2, Clock, AlertTriangle } from 'lucide-react';

export default function PublishPage() {
  const params = useParams<{ id: string }>();
  const projectId = parseInt(params.id);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [schedules, setSchedules] = useState<PublishSchedule[]>([]);
  const [platforms, setPlatforms] = useState<{ id: string; name: string }[]>([]);
  const [showSchedule, setShowSchedule] = useState(false);
  const [selectedChapter, setSelectedChapter] = useState('');
  const [selectedPlatform, setSelectedPlatform] = useState('');
  const [scheduleDate, setScheduleDate] = useState('');

  useEffect(() => {
    getChapters(projectId).then(setChapters).catch(() => {});
    getSchedules(projectId).then(setSchedules).catch(() => {});
    listPlatforms().then(r => setPlatforms(r.platforms)).catch(() => {});
  }, [projectId]);

  async function handleSchedule() {
    if (!selectedChapter || !selectedPlatform || !scheduleDate) return;
    const schedule = await createSchedule(projectId, { chapter_id: parseInt(selectedChapter), platform: selectedPlatform, scheduled_at: new Date(scheduleDate).toISOString() });
    setSchedules(prev => [...prev, schedule]);
    setShowSchedule(false);
    setSelectedChapter('');
    setSelectedPlatform('');
    setScheduleDate('');
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold flex items-center gap-2 mb-6">
        <Share2 className="h-6 w-6 text-primary" />
        发布管理
      </h1>

      {/* Platform info */}
      <Card className="mb-6">
        <CardHeader><CardTitle>发布平台</CardTitle></CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {platforms.map(p => (
              <span key={p.id} className="px-3 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-medium">
                {p.name}
              </span>
            ))}
            {platforms.length === 0 && (
              <p className="text-muted-foreground text-sm">暂无可用平台</p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Schedule creation */}
      <Card className="mb-6">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>定时发布</CardTitle>
          <Button size="sm" onClick={() => setShowSchedule(!showSchedule)}>
            <Calendar className="h-4 w-4 mr-1" />
            {showSchedule ? '取消' : '新建计划'}
          </Button>
        </CardHeader>
        {showSchedule && (
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-4">
              <select
                className="h-10 rounded-md border bg-background px-3 py-2 text-sm col-span-1"
                value={selectedChapter}
                onChange={e => setSelectedChapter(e.target.value)}
              >
                <option value="">选择章节...</option>
                {chapters.map(ch => (
                  <option key={ch.id} value={ch.id}>{ch.title}</option>
                ))}
              </select>
              <select
                className="h-10 rounded-md border bg-background px-3 py-2 text-sm col-span-1"
                value={selectedPlatform}
                onChange={e => setSelectedPlatform(e.target.value)}
              >
                <option value="">选择平台...</option>
                {platforms.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
              <Input
                type="datetime-local"
                className="col-span-1"
                value={scheduleDate}
                onChange={e => setScheduleDate(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowSchedule(false)}>取消</Button>
              <Button onClick={handleSchedule} disabled={!selectedChapter || !selectedPlatform || !scheduleDate}>
                创建计划
              </Button>
            </div>
          </CardContent>
        )}
      </Card>

      {/* Schedules */}
      <Card>
        <CardHeader><CardTitle>发布计划</CardTitle></CardHeader>
        <CardContent>
          {schedules.length === 0 ? (
            <p className="text-muted-foreground">暂无发布计划</p>
          ) : (
            <div className="space-y-3">
              {schedules.map(s => (
                <div key={s.id} className="flex items-center justify-between p-3 border rounded">
                  <div className="flex items-center gap-3">
                    {s.status === 'sent' ? (
                      <CheckCircle2 className="h-5 w-5 text-green-500" />
                    ) : s.status === 'failed' ? (
                      <AlertTriangle className="h-5 w-5 text-red-500" />
                    ) : (
                      <Clock className="h-5 w-5 text-muted-foreground" />
                    )}
                    <div>
                      <p className="font-medium">{s.platform} - {s.chapter_id}</p>
                      <p className="text-sm text-muted-foreground">
                        {new Date(s.scheduled_at).toLocaleString('zh-CN')} · {s.status}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}


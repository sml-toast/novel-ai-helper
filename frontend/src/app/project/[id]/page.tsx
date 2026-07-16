/**项目概览 - 项目详情、章节列表、角色预览**/

'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { getProject, getChapters, getCharacters, type Chapter, type Project, type Character } from '@/lib/api-client';
import { formatDate } from '@/lib/utils';
import { useAppStore } from '@/stores/app-store';
import { BookOpen, FileText, Users, Pencil, Plus, Eye } from 'lucide-react';

export default function ProjectPage({ params }: { params: { id: string } }) {
  const projectId = parseInt(params.id);
  const router = useRouter();
  const { currentProject, setCurrentProject } = useAppStore();
  const [project, setProject] = useState<Project | null>(null);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [characters, setCharacters] = useState<Character[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      getProject(projectId),
      getChapters(projectId),
      getCharacters(projectId),
    ]).then(([p, c, chars]) => {
      setProject(p);
      setChapters(c);
      setCharacters(chars);
      setCurrentProject(p);
    }).catch(() => {
      router.push('/');
    }).finally(() => setLoading(false));
  }, [projectId, router, setCurrentProject]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen text-muted-foreground">
        加载中...
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex items-center justify-center min-h-screen text-muted-foreground">
        项目不存在
      </div>
    );
  }

  return (
    <div className="p-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold">{project.name}</h1>
          {project.genre && (
            <p className="text-muted-foreground mt-1">类型: {project.genre}</p>
          )}
        </div>
        <div className="flex gap-3">
          <Button onClick={() => router.push(`/project/${projectId}/writing`)} variant="outline">
            <Pencil className="h-4 w-4 mr-1" />
            开始写作
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <BookOpen className="h-8 w-8 text-primary" />
            <div>
              <p className="text-2xl font-bold">{chapters.length}</p>
              <p className="text-sm text-muted-foreground">章节</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <FileText className="h-8 w-8 text-blue-500" />
            <div>
              <p className="text-2xl font-bold">
                {chapters.reduce((s, c) => s + c.word_count, 0).toLocaleString()}
              </p>
              <p className="text-sm text-muted-foreground">字数</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <Users className="h-8 w-8 text-green-500" />
            <div>
              <p className="text-2xl font-bold">{characters.length}</p>
              <p className="text-sm text-muted-foreground">角色</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <Eye className="h-8 w-8 text-purple-500" />
            <div>
              <p className="text-2xl font-bold">
                {chapters.filter(c => c.status === 'published').length}
              </p>
              <p className="text-sm text-muted-foreground">已发布</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Project info */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <Card>
          <CardHeader>
            <CardTitle>项目信息</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm text-muted-foreground">创建时间</p>
              <p>{formatDate(project.created_at)}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">最后更新</p>
              <p>{formatDate(project.updated_at)}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">状态</p>
              <p className="capitalize">
                {project.status === 'draft' ? '草稿' : '创作中'}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>小说信息</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {project.outline && (
              <div>
                <p className="text-sm text-muted-foreground">故事大纲</p>
                <p className="text-sm line-clamp-3">{project.outline}</p>
              </div>
            )}
            {project.world_building && (
              <div>
                <p className="text-sm text-muted-foreground">世界观设定</p>
                <p className="text-sm line-clamp-3">{project.world_building}</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent chapters */}
      <Card>
        <CardHeader className="flex items-center justify-between">
          <CardTitle>最近章节</CardTitle>
          <Button onClick={() => router.push(`/project/${projectId}/writing`)} size="sm">
            <Plus className="h-4 w-4 mr-1" />
            新建章节
          </Button>
        </CardHeader>
        <CardContent>
          {chapters.length === 0 ? (
            <p className="text-muted-foreground">还没有章节，开始创作吧</p>
          ) : (
            <div className="space-y-3">
              {[...chapters].sort((a, b) => b.order_num - a.order_num).slice(0, 5).map(chapter => (
                <div key={chapter.id} className="flex items-center justify-between p-3 border rounded hover:bg-accent/50 transition-colors">
                  <div className="flex-1">
                    <p className="font-medium">{chapter.title}</p>
                    <p className="text-sm text-muted-foreground">
                      {chapter.word_count.toLocaleString()} 字 · {chapter.status} · {formatDate(chapter.updated_at)}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => router.push(`/project/${projectId}/writing?chapter=${chapter.id}`)}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

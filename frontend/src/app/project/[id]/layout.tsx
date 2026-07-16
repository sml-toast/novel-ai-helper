/**项目页面布局 - 侧边导航 + 主内容区**/

'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { getProject, type Project } from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import { useAppStore } from '@/stores/app-store';
import {
  BookOpen, FileText, Users, Library, Share2, GitBranch,
  Search, Settings, ArrowLeft, PenLine, Flag,
} from 'lucide-react';

const navItems = [
  { href: '/project/[id]', label: '概览', icon: BookOpen, matchFn: (p: string) => p === `/project/[id]` },
  { href: '/project/[id]/writing', label: '写作', icon: PenLine, matchFn: (p: string) => p === `/project/[id]/writing` },
  { href: '/project/[id]/characters', label: '角色', icon: Users, matchFn: (p: string) => p.includes('/characters') },
  { href: '/project/[id]/kb', label: '知识库', icon: Library, matchFn: (p: string) => p.includes('/kb') },
  { href: '/project/[id]/foreshadowing', label: '伏笔', icon: Flag, matchFn: (p: string) => p.includes('/foreshadowing') },
  { href: '/project/[id]/graph', label: '图谱', icon: GitBranch, matchFn: (p: string) => p.includes('/graph') },
  { href: '/project/[id]/publish', label: '发布', icon: Share2, matchFn: (p: string) => p.includes('/publish') },
  { href: '/project/[id]/search', label: '搜索', icon: Search, matchFn: (p: string) => p.includes('/search') },
  { href: '/settings', label: '设置', icon: Settings, matchFn: (p: string) => p.startsWith('/settings') },
];

export default function ProjectLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: { id: string };
}) {
  const projectId = parseInt(params.id);
  const pathname = usePathname();
  const router = useRouter();
  const [project, setProject] = useState<Project | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const { setCurrentProject } = useAppStore();

  useEffect(() => {
    getProject(projectId).then(p => {
      setProject(p);
      setCurrentProject(p);
    }).catch(() => {
      router.push('/');
    });
  }, [projectId, router, setCurrentProject]);

  if (!project) {
    return (
      <div className="flex items-center justify-center min-h-screen text-muted-foreground">
        加载中...
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Sidebar */}
      <aside className={`${collapsed ? 'w-14' : 'w-56'} border-r bg-card/50 flex flex-col transition-all duration-200`}>
        {/* Project title */}
        <div className="p-3 border-b flex items-center gap-2">
          <Button variant="ghost" size="icon" className="shrink-0" onClick={() => router.push('/')}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          {!collapsed && (
            <span className="font-semibold truncate text-sm">{project.name}</span>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 p-2 space-y-1">
          {navItems.map(item => {
            const href = item.href.replace('[id]', params.id);
            const isActive = item.matchFn(pathname);
            const Icon = item.icon;
            return (
              <Link key={item.href} href={href}>
                <div className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors ${
                  isActive
                    ? 'bg-primary/10 text-primary font-medium'
                    : 'hover:bg-accent text-muted-foreground hover:text-foreground'
                }`}>
                  <Icon className="h-4 w-4 shrink-0" />
                  {!collapsed && <span>{item.label}</span>}
                </div>
              </Link>
            );
          })}
        </nav>

        {/* Collapse toggle */}
        <div className="p-2 border-t">
          <Button
            variant="ghost"
            size="sm"
            className="w-full text-xs text-muted-foreground"
            onClick={() => setCollapsed(!collapsed)}
          >
            {collapsed ? '→' : '收起'}
          </Button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto">
        {children}
      </main>
    </div>
  );
}

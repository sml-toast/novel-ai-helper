/**搜索页面 - 网络搜索 + 历史文档搜索**/

'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { webSearch, historySearch, type SearchResult } from '@/lib/api-client';
import { Search, Globe, BookOpen } from 'lucide-react';

export default function SearchPage() {
  const params = useParams<{ id: string }>();
  const projectId = parseInt(params.id);
  const [tab, setTab] = useState<'web' | 'history'>('web');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);

  async function handleSearch() {
    if (!query.trim()) return;
    setLoading(true);
    try {
      let res: SearchResult[];
      if (tab === 'web') {
        res = await webSearch(query);
      } else {
        res = await historySearch(projectId, query);
      }
      setResults(res);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold flex items-center gap-2 mb-6">
        <Search className="h-6 w-6 text-primary" />
        搜索
      </h1>

      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        <Button
          variant={tab === 'web' ? 'default' : 'outline'}
          onClick={() => setTab('web')}
        >
          <Globe className="h-4 w-4 mr-1" />
          网络搜索
        </Button>
        <Button
          variant={tab === 'history' ? 'default' : 'outline'}
          onClick={() => setTab('history')}
        >
          <BookOpen className="h-4 w-4 mr-1" />
          历史文档
        </Button>
      </div>

      {/* Search input */}
      <div className="flex gap-3 mb-6">
        <Input
          placeholder={tab === 'web' ? '搜索网络资料...' : '搜索项目历史和笔记...'}
          value={query}
          onChange={e => setQuery(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleSearch()}
        />
        <Button onClick={handleSearch} disabled={loading}>
          {loading ? '搜索中...' : '搜索'}
        </Button>
      </div>

      {/* Results */}
      {results.length > 0 && (
        <div className="space-y-3">
          {results.map((r, i) => (
            <Card key={i}>
              <CardContent className="p-4">
                <h3 className="font-medium mb-1">{r.title}</h3>
                <p className="text-sm text-muted-foreground line-clamp-3">{r.content}</p>
                {r.category && (
                  <p className="text-xs text-muted-foreground mt-2">分类: {r.category}</p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {loading && (
        <div className="text-center py-8 text-muted-foreground">搜索中...</div>
      )}
    </div>
  );
}

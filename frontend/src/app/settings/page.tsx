/**系统设置页面 - 语言、主题、AI配置、提示词、模块开关、日志、Skills、MCP**/

'use client'

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  getSettings, updateSetting, seedSettings, getLogs, clearLogs,
  getSkills, getCustomSkills, createCustomSkill, deleteCustomSkill,
  getMCPServers, createMCPServer, updateMCPServer, deleteMCPServer,
  testAIConnection,
  type SystemConfig, type Skill, type MCPServer,
} from '@/lib/api-client';
import { useTheme } from '@/components/theme-provider';
import {
  Globe, Palette, Bot, BookOpen, Settings as SettingsIcon, Clock,
  Trash2, RefreshCw, ArrowLeft, Cpu, Plus, X, Wifi, WifiOff, Download, Repeat, Zap
} from 'lucide-react';

const SETTINGS_GROUPS = [
  { id: 'general', title: '通用', icon: Globe },
  { id: 'theme', title: '主题', icon: Palette },
  { id: 'ai', title: 'AI', icon: Bot },
  { id: 'prompts', title: '提示词', icon: BookOpen },
  { id: 'skills', title: '技能', icon: Cpu },
  { id: 'mcp', title: 'MCP', icon: Wifi },
  { id: 'modules', title: '模块', icon: SettingsIcon },
  { id: 'logs', title: '日志', icon: Clock },
];

export default function SettingsPage() {
  const router = useRouter();
  const [configs, setConfigs] = useState<SystemConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('general');
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const { setTheme } = useTheme();

  // Skills state
  const [skills, setSkills] = useState<{ prebuilt: Skill[]; enabled_ids: string[] } | null>(null);
  const [customSkills, setCustomSkills] = useState<any[]>([]);
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillDesc, setNewSkillDesc] = useState('');

  // MCP state
  const [mcpServers, setMcpServers] = useState<MCPServer[]>([]);
  const [newMcpName, setNewMcpName] = useState('');
  const [newMcpUrl, setNewMcpUrl] = useState('');
  const [newMcpDesc, setNewMcpDesc] = useState('');
  const [editingMcpKey, setEditingMcpKey] = useState<string | null>(null);
  const [editMcpUrl, setEditMcpUrl] = useState('');

  // AI test state
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; error?: string } | null>(null);
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [selectedModel, setSelectedModel] = useState('');

  // Log state
  const [logLines, setLogLines] = useState<string[]>([]);
  const [logStats, setLogStats] = useState<any>(null);
  const [logFiles, setLogFiles] = useState<any[]>([]);
  const [logLevels, setLogLevels] = useState<string[]>([]);
  const [logCategories, setLogCategories] = useState<string[]>([]);
  const [logLevel, setLogLevel] = useState('');
  const [logCategory, setLogCategory] = useState('');
  const [logSearch, setLogSearch] = useState('');
  const [selectedLogFile, setSelectedLogFile] = useState('app.api.ai.log');
  const [logLineCount, setLogLineCount] = useState(100);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadSettings();
    loadSkills();
    loadMcp();
    loadLogMeta();
    loadLogStats();
    loadLogFiles();
  }, []);

  async function loadSettings() {
    setLoading(true);
    try { await seedSettings(); } catch {}
    const data = await getSettings();
    setConfigs(data);
    setLoading(false);
  }

  async function loadSkills() {
    try {
      const [s, cs] = await Promise.all([getSkills(), getCustomSkills()]);
      setSkills(s);
      setCustomSkills(cs);
    } catch {}
  }

  async function loadMcp() {
    try {
      setMcpServers(await getMCPServers());
    } catch {}
  }

  async function handleUpdate(key: string, value: string) {
    await updateSetting(key, value);
    setConfigs(prev => prev.map(c => c.key === key ? { ...c, value } : c));
  }

  async function handleSavePrompt(key: string) {
    await handleUpdate(key, editValue);
    setEditingKey(null);
    setEditValue('');
  }

  const getConfig = (key: string) => configs.find(c => c.key === key);

  // Log management functions
  async function loadLogMeta() {
    setLogLevels(['DEBUG', 'INFO', 'WARNING', 'ERROR', 'CRITICAL']);
    setLogCategories(['system', 'api', 'auth', 'ai', 'database', 'config', 'error', 'security']);
  }

  async function loadLogStats() {
    try {
      const stats = await fetch('/api/logs/stats').then(r => r.json());
      setLogStats(stats);
    } catch {}
  }

  async function loadLogFiles() {
    try {
      const data = await fetch('/api/log/files').then(r => r.json());
      const files = (data.files || []).map((f: any) => f.name);
      setLogFiles(files);
      // Default to first file or ai.log
      if (!files.includes(selectedLogFile)) {
        const def = files.find((f: string) => f.includes('.ai.')) || files[0];
        if (def) setSelectedLogFile(def);
      }
    } catch {}
  }

  async function refreshLogs() {
    setRefreshing(true);
    const params = new URLSearchParams({
      lines: String(Math.min(Math.max(logLineCount, 1), 1000)),
    });
    if (selectedLogFile) params.set('filename', selectedLogFile);
    if (logLevel) params.set('level', logLevel);
    if (logCategory) params.set('category', logCategory);
    if (logSearch) params.set('search', logSearch);
    try {
      const data = await fetch(`/api/logs?${params}`).then(r => r.json());
      setLogLines(data.lines || []);
      await loadLogStats();
    } catch (e) {
      setLogLines(['加载日志失败: ' + (e instanceof Error ? e.message : String(e))]);
    } finally {
      setRefreshing(false);
    }
  }

  async function handleCompressLogs() {
    try {
      await fetch('/api/logs/compress', { method: 'POST' });
      await loadLogStats();
      await loadLogFiles();
    } catch {}
  }

  async function handleClearLogs() {
    try {
      await fetch('/api/logs/clear-all', { method: 'POST' });
      setLogLines([]);
      setLogStats(null);
      await loadLogFiles();
    } catch {}
  }

  async function handleRotateLogs() {
    try {
      await fetch('/api/logs/rotate', { method: 'POST' });
      await loadLogStats();
      await loadLogFiles();
    } catch {}
  }

  const renderGeneralSettings = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Label htmlFor="language" className="text-sm font-medium">界面语言</Label>
        <select id="language" value={getConfig('language')?.value || 'zh-CN'}
          onChange={e => handleUpdate('language', e.target.value)}
          className="h-10 rounded-md border bg-background px-3 py-2 text-sm">
          <option value="zh-CN">中文</option>
          <option value="en-US">English</option>
          <option value="ja-JP">日本語</option>
          <option value="ko-KR">한국어</option>
        </select>
      </div>
    </div>
  );

  const renderThemeSettings = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Label htmlFor="theme-mode" className="text-sm font-medium">主题模式</Label>
        <select id="theme-mode" value={getConfig('theme_mode')?.value || 'system'}
          onChange={e => { handleUpdate('theme_mode', e.target.value); setTheme(e.target.value as any); }}
          className="h-10 rounded-md border bg-background px-3 py-2 text-sm">
          <option value="system">跟随系统</option>
          <option value="light">浅色</option>
          <option value="dark">深色</option>
        </select>
      </div>
      <div className="flex items-center justify-between">
        <Label htmlFor="accent-color" className="text-sm font-medium">强调色</Label>
        <Input id="accent-color" type="color" value={getConfig('accent_color')?.value || '#6366f1'}
          onChange={e => handleUpdate('accent_color', e.target.value)} className="h-10 w-14 p-1" />
      </div>
      <div className="flex items-center justify-between">
        <Label htmlFor="font-size" className="text-sm font-medium">编辑器字号</Label>
        <Input id="font-size" type="number" min={12} max={24}
          value={getConfig('font_size')?.value || '16'}
          onChange={e => handleUpdate('font_size', e.target.value)} className="w-20" />
      </div>
    </div>
  );

  const renderAISettings = () => {
    const provider = getConfig('ai_provider')?.value || 'openai';
    const baseUrl = getConfig('custom_base_url')?.value || '';
    const apiKey = getConfig('custom_api_key')?.value || '';
    const model = getConfig('ai_model')?.value || getConfig('custom_model')?.value || 'gpt-4o';

    async function handleFetchModels() {
      setTesting(true);
      try {
        const res = await testAIConnection({
          provider_type: provider,
          base_url: provider === 'openai_compatible' ? baseUrl : undefined,
          api_key: provider === 'openai_compatible' ? apiKey : undefined,
        });
        if (res.success && res.models) {
          setAvailableModels(res.models);
          setSelectedModel(model);
        } else {
          setTestResult({ success: false, error: res.error || '无法获取模型列表' });
        }
      } catch (e) {
        setTestResult({ success: false, error: e instanceof Error ? e.message : '获取模型失败' });
      } finally {
        setTesting(false);
      }
    }

    async function handleTest() {
      setTesting(true);
      setTestResult(null);
      setAvailableModels([]);
      try {
        const res = await testAIConnection({
          provider_type: provider,
          base_url: provider === 'openai_compatible' ? baseUrl : undefined,
          api_key: provider === 'openai_compatible' ? apiKey : undefined,
          model: model,
        });
        setTestResult(res);
        if (res.success && res.models) {
          setAvailableModels(res.models);
          setSelectedModel(model);
        }
      } catch (e) {
        setTestResult({ success: false, error: e instanceof Error ? e.message : '测试失败' });
      } finally {
        setTesting(false);
      }
    }

    async function handleSave() {
      const modelKey = provider === 'openai_compatible' ? 'custom_model' : 'ai_model';
      await handleUpdate(modelKey, selectedModel || model);
      await handleUpdate('ai_temperature', getConfig('ai_temperature')?.value || '0.7');
      await handleUpdate('ai_max_tokens', getConfig('ai_max_tokens')?.value || '4096');
      setTestResult({ success: true, error: undefined });
    }

    return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Label className="text-sm font-medium">主 AI 提供商</Label>
        <select value={provider}
          onChange={e => { handleUpdate('ai_provider', e.target.value); setSelectedModel(''); setAvailableModels([]); }}
          className="h-10 rounded-md border bg-background px-3 py-2 text-sm">
          <option value="openai">OpenAI</option>
          <option value="anthropic">Anthropic Claude</option>
          <option value="openai_compatible">自定义 (OpenAI 兼容)</option>
          <option value="ollama">Ollama (本地)</option>
        </select>
      </div>
      {provider === 'openai_compatible' && (
        <>
          <div className="flex items-center justify-between">
            <Label className="text-sm font-medium">API 地址</Label>
            <Input value={baseUrl}
              onChange={e => handleUpdate('custom_base_url', e.target.value)} className="w-64 font-mono text-xs" placeholder="http://localhost:11434/v1" />
          </div>
          <div className="flex items-center justify-between">
            <Label className="text-sm font-medium">API Key</Label>
            <Input type="password" value={apiKey}
              onChange={e => handleUpdate('custom_api_key', e.target.value)} className="w-48 font-mono text-xs" placeholder="sk-..." />
          </div>
        </>
      )}
      <div className="flex items-center justify-between gap-2">
        <Label className="text-sm font-medium shrink-0">当前模型</Label>
        <div className="flex gap-2 flex-1">
          {availableModels.length > 0 ? (
            <select value={selectedModel} onChange={e => setSelectedModel(e.target.value)}
              className="h-10 rounded-md border bg-background px-3 py-2 text-sm flex-1 max-w-[300px] overflow-hidden text-ellipsis"
              title={selectedModel}>
              {availableModels.map(m => <option key={m} value={m} title={m}>{m}</option>)}
            </select>
          ) : (
            <Input value={selectedModel || model} onChange={e => setSelectedModel(e.target.value)} className="w-40" />
          )}
          <Button variant="outline" size="sm" onClick={handleFetchModels} disabled={testing} className="shrink-0">
            获取模型
          </Button>
        </div>
      </div>
      <div className="flex items-center justify-between">
        <Label className="text-sm font-medium">温度</Label>
        <Input type="number" step={0.1} min={0} max={2}
          value={getConfig('ai_temperature')?.value || '0.7'}
          onChange={e => handleUpdate('ai_temperature', e.target.value)} className="w-20" />
      </div>
      <div className="flex items-center justify-between">
        <Label className="text-sm font-medium">最大 Token</Label>
        <Input type="number" value={getConfig('ai_max_tokens')?.value || '4096'}
          onChange={e => handleUpdate('ai_max_tokens', e.target.value)} className="w-24" />
      </div>

      <div className="flex gap-2 pt-2">
        <Button variant="outline" size="sm" onClick={handleTest} disabled={testing}>
          {testing ? '测试中...' : '测试连接'}
        </Button>
        <Button variant="outline" size="sm" onClick={handleSave}>
          保存
        </Button>
      </div>

      {testResult && (
        <div className={`rounded-lg p-3 text-sm ${
          testResult.success
            ? 'bg-green-50 text-green-700 border border-green-200'
            : 'bg-red-50 text-red-700 border border-red-200'
        }`}>
          {testResult.success ? '连接成功' : testResult.error}
        </div>
      )}
    </div>
  );};

  const renderPromptSettings = () => (
    <div className="space-y-4">
      {['prompt_chat','prompt_ideation','prompt_conflict_check','prompt_personify','prompt_copyright_check','prompt_storyboard'].map(key => {
        const cfg = getConfig(key);
        const names: Record<string, string> = {
          prompt_chat: '对话', prompt_ideation: '构思', prompt_conflict_check: '冲突检查',
          prompt_personify: '拟人化', prompt_copyright_check: '版权警示', prompt_storyboard: '分镜',
        };
        return (
          <div key={key} className="border rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-medium">{names[key]}</h4>
              {editingKey === key
                ? <Button size="sm" onClick={() => handleSavePrompt(key)}>保存</Button>
                : <Button variant="ghost" size="sm" onClick={() => { setEditingKey(key); setEditValue(cfg?.value || ''); }}>编辑</Button>}
            </div>
            {editingKey === key
              ? <Textarea value={editValue} onChange={e => setEditValue(e.target.value)} rows={3} className="font-mono text-sm" />
              : <p className="text-sm text-muted-foreground line-clamp-2">{cfg?.value || '未设置'}</p>}
          </div>
        );
      })}
    </div>
  );

  const renderSkillsSettings = () => (
    <div className="space-y-6">
      <div>
        <h3 className="font-medium mb-3">预置技能</h3>
        <div className="grid gap-3">
          {skills?.prebuilt.map(s => (
            <div key={s.id} className="flex items-center justify-between border rounded-lg p-3">
              <div>
                <p className="font-medium">{s.name}</p>
                <p className="text-sm text-muted-foreground">{s.description}</p>
              </div>
              <Switch checked={skills.enabled_ids.includes(s.id)} />
            </div>
          ))}
        </div>
      </div>
      <div>
        <h3 className="font-medium mb-3">自定义技能</h3>
        <div className="flex gap-2 mb-3">
          <Input placeholder="技能名称" value={newSkillName} onChange={e => setNewSkillName(e.target.value)} />
          <Input placeholder="描述" value={newSkillDesc} onChange={e => setNewSkillDesc(e.target.value)} />
          <Button size="sm" disabled={!newSkillName.trim()} onClick={async () => {
            await createCustomSkill(newSkillName.trim(), newSkillDesc.trim());
            setNewSkillName(''); setNewSkillDesc('');
            loadSkills();
          }}><Plus className="h-4 w-4 mr-1" />添加</Button>
        </div>
        {customSkills.length === 0
          ? <p className="text-sm text-muted-foreground">暂无自定义技能</p>
          : customSkills.map(cs => (
              <div key={cs.key} className="flex items-center justify-between border rounded-lg p-3">
                <div>
                  <p className="font-medium">{cs.name}</p>
                  <p className="text-sm text-muted-foreground">{cs.description}</p>
                </div>
                <Button variant="ghost" size="icon" className="text-destructive" onClick={async () => {
                  await deleteCustomSkill(cs.key.replace('skill_', ''));
                  loadSkills();
                }}><Trash2 className="h-4 w-4" /></Button>
              </div>
            ))}
      </div>
    </div>
  );

  const renderMcpSettings = () => (
    <div className="space-y-4">
      <div>
        <h3 className="font-medium mb-3">添加 MCP 服务器</h3>
        <div className="flex gap-2 mb-3">
          <Input placeholder="服务器名称（如：github）" value={newMcpName} onChange={e => setNewMcpName(e.target.value)} />
          <Input placeholder="URL（如：https://api...）" value={newMcpUrl} onChange={e => setNewMcpUrl(e.target.value)} />
          <Button size="sm" disabled={!newMcpName.trim() || !newMcpUrl.trim()} onClick={async () => {
            await createMCPServer(newMcpName.trim(), newMcpUrl.trim(), newMcpDesc.trim());
            setNewMcpName(''); setNewMcpUrl(''); setNewMcpDesc('');
            loadMcp();
          }}><Plus className="h-4 w-4 mr-1" />添加</Button>
        </div>
      </div>
      <div>
        <h3 className="font-medium mb-3">已配置服务器</h3>
        {mcpServers.length === 0
          ? <p className="text-sm text-muted-foreground">暂无已配置的 MCP 服务器</p>
          : mcpServers.map(s => (
              <div key={s.key} className="flex items-center justify-between border rounded-lg p-3 mb-2">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    {s.status === 'connected' ? <Wifi className="h-4 w-4 text-green-500" /> : <WifiOff className="h-4 w-4 text-muted-foreground" />}
                    <span className="font-medium">{s.name}</span>
                  </div>
                  {editingMcpKey === s.key
                    ? <div className="flex gap-2 mt-2">
                        <Input value={editMcpUrl} onChange={e => setEditMcpUrl(e.target.value)} placeholder="URL" />
                        <Button size="sm" onClick={async () => {
                          await updateMCPServer(s.key.replace('mcp_server_', ''), editMcpUrl);
                          setEditingMcpKey(null); loadMcp();
                        }}>保存</Button>
                        <Button variant="ghost" size="sm" onClick={() => setEditingMcpKey(null)}>取消</Button>
                      </div>
                    : <p className="text-sm text-muted-foreground mt-1" onClick={() => { setEditingMcpKey(s.key); setEditMcpUrl(s.url); }}>{s.url}</p>}
                </div>
                <Button variant="ghost" size="icon" className="text-destructive ml-2" onClick={async () => {
                  await deleteMCPServer(s.key.replace('mcp_server_', ''));
                  loadMcp();
                }}><Trash2 className="h-4 w-4" /></Button>
              </div>
            ))}
      </div>
    </div>
  );

  const renderModuleSettings = () => (
    <div className="space-y-4">
      {[
        { key: 'module_graph', label: '知识图谱模块' },
        { key: 'module_publish', label: '发布管理模块' },
        { key: 'module_search', label: '搜索模块' },
      ].map(m => (
        <div key={m.key} className="flex items-center justify-between">
          <Label className="text-sm font-medium">{m.label}</Label>
          <Switch checked={getConfig(m.key)?.value === 'true'}
            onCheckedChange={v => handleUpdate(m.key, String(v))} />
        </div>
      ))}
      <div className="flex items-center justify-between">
        <Label className="text-sm font-medium">自动保存间隔（秒）</Label>
        <Input type="number" value={getConfig('auto_save_interval')?.value || '30'}
          onChange={e => handleUpdate('auto_save_interval', e.target.value)} className="w-16" />
      </div>
    </div>
  );

  const renderLogs = () => (
    <div className="space-y-4">
      {/* Top row: file selector + line count + action buttons */}
      <div className="flex gap-4 flex-wrap items-center">
        <div className="flex gap-2 items-center">
          <Label className="text-sm font-medium">日志文件:</Label>
          <select
            value={selectedLogFile}
            onChange={(e) => { setSelectedLogFile(e.target.value); refreshLogs(); }}
            className="h-10 rounded-md border bg-background px-3 py-2 text-sm shrink-0"
          >
            {logFiles.length === 0 ? (
              <option>加载中...</option>
            ) : (
              <>
                <option value="">全部文件</option>
                {logFiles.map(f => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </>
            )}
          </select>
        </div>
        <div className="flex gap-2 items-center">
          <Label className="text-sm font-medium">行数:</Label>
          <select
            value={logLineCount}
            onChange={(e) => { setLogLineCount(Number(e.target.value)); refreshLogs(); }}
            className="h-10 rounded-md border bg-background px-3 py-2 text-sm w-20"
          >
            {[50, 100, 200, 500, 1000].map(n => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </div>
        <div className="ml-auto flex gap-2">
          <Button size="sm" onClick={refreshLogs} disabled={refreshing}>
            {refreshing ? '刷新中...' : <RefreshCw className="h-4 w-4 mr-1" />}刷新
          </Button>
          <Button size="sm" onClick={handleCompressLogs}>
            <Zap className="h-4 w-4 mr-1" />压缩
          </Button>
          <Button size="sm" onClick={handleRotateLogs}>
            <Repeat className="h-4 w-4 mr-1" />轮转
          </Button>
          <Button variant="outline" size="sm" onClick={handleClearLogs}>
            <Trash2 className="h-4 w-4 mr-1" />清空
          </Button>
        </div>
      </div>

      {/* Filters: level, category, search */}
      <div className="flex gap-4 flex-wrap">
        <div className="flex gap-2 items-center">
          <Label className="text-sm font-medium">日志级别:</Label>
          <select value={logLevel} onChange={(e) => { setLogLevel(e.target.value); refreshLogs(); }} className="h-10 rounded-md border bg-background px-3">
            <option value="">全部</option>
            {logLevels.map(l => <option key={l} value={l}>{l}</option>)}
          </select>
        </div>
        <div className="flex gap-2 items-center">
          <Label className="text-sm font-medium">分类:</Label>
          <select value={logCategory} onChange={(e) => { setLogCategory(e.target.value); refreshLogs(); }} className="h-10 rounded-md border bg-background px-3">
            <option value="">全部</option>
            {logCategories.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="flex gap-2 items-center">
          <Label className="text-sm font-medium">搜索:</Label>
          <Input value={logSearch} onChange={(e) => { setLogSearch(e.target.value); refreshLogs(); }} placeholder="关键字搜索" className="w-48" />
        </div>
      </div>

      {/* Stats card */}
      {logStats && (
        <div className="grid grid-cols-2 gap-4 mb-4 p-4 bg-muted rounded-lg">
          <div>
            <p className="text-sm font-medium">日志统计</p>
            <p className="text-xs text-muted-foreground">文件: {logStats.log_files_count} | 压缩: {logStats.compressed_files_count} | 大小: {logStats.total_size_mb} MB</p>
          </div>
          <div>
            <p className="text-sm font-medium mb-1">级别分布</p>
            {Object.entries(logStats.levels_distribution).map(([level, count]) => (
              <div key={level} className="flex justify-between text-xs">
                <span>{level}</span><span className="font-mono">{String(count)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Log viewer */}
      <div className="bg-black text-green-400 font-mono text-sm p-4 rounded-lg max-h-[60vh] overflow-y-auto">
        <pre className="whitespace-pre-wrap">{logLines.length === 0 ? '暂无日志...' : logLines.join('\n')}</pre>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="text-center py-8 text-muted-foreground">加载中...</div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      {/* Header with back button */}
      <div className="flex items-center gap-3 mb-6">
        <Button variant="ghost" size="icon" onClick={() => router.back()}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <SettingsIcon className="h-6 w-6 text-primary" />
          系统设置
        </h1>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        {SETTINGS_GROUPS.map(group => {
          const Icon = group.icon;
          return (
            <Button key={group.id} variant={activeTab === group.id ? 'default' : 'outline'} size="sm"
              onClick={() => setActiveTab(group.id)}>
              <Icon className="h-4 w-4 mr-1" />{group.title}
            </Button>
          );
        })}
      </div>

      {/* Content */}
      <Card>
        <CardHeader>
          <CardTitle>{SETTINGS_GROUPS.find(g => g.id === activeTab)?.title}</CardTitle>
          <CardDescription>
            {activeTab === 'general' && '界面语言等通用设置'}
            {activeTab === 'theme' && '自定义外观'}
            {activeTab === 'ai' && 'AI 提供商和模型参数'}
            {activeTab === 'prompts' && '自定义 AI 角色提示词'}
            {activeTab === 'skills' && 'AI 技能管理、安装'}
            {activeTab === 'mcp' && 'MCP 服务器连接配置'}
            {activeTab === 'modules' && '模块开关'}
            {activeTab === 'logs' && '应用日志查看、过滤、压缩、导出'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {activeTab === 'general' && renderGeneralSettings()}
          {activeTab === 'theme' && renderThemeSettings()}
          {activeTab === 'ai' && renderAISettings()}
          {activeTab === 'prompts' && renderPromptSettings()}
          {activeTab === 'skills' && renderSkillsSettings()}
          {activeTab === 'mcp' && renderMcpSettings()}
          {activeTab === 'modules' && renderModuleSettings()}
          {activeTab === 'logs' && renderLogs()}
        </CardContent>
      </Card>
    </div>
  );
}

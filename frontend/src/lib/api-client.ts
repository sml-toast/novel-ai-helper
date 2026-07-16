/** API客户端 - 封装fetch + SSE流式读取（相对路径走 Next.js rewrite） */

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || `API error ${res.status}`);
  }
  return res.json();
}

// ==================== Projects ====================

export async function getProjects() {
  return request<Project[]>('/api/projects');
}

export async function createProject(data: Partial<Project>) {
  return request<Project>('/api/projects', { method: 'POST', body: JSON.stringify(data) });
}

export async function getProject(id: number) {
  return request<Project>(`/api/projects/${id}`);
}

export async function updateProject(id: number, data: Partial<Project>) {
  return request<Project>(`/api/projects/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export async function deleteProject(id: number) {
  return request<void>(`/api/projects/${id}`, { method: 'DELETE' });
}

// ==================== Chapters ====================

export async function getChapters(projectId: number) {
  return request<Chapter[]>(`/api/chapters?project_id=${projectId}`);
}

export async function createChapter(projectId: number, data: Partial<Chapter>) {
  return request<Chapter>(`/api/chapters?project_id=${projectId}`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getChapter(id: number) {
  return request<Chapter>(`/api/chapters/${id}`);
}

export async function updateChapter(id: number, data: Partial<Chapter>) {
  return request<Chapter>(`/api/chapters/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export async function deleteChapter(id: number) {
  return request<void>(`/api/chapters/${id}`, { method: 'DELETE' });
}

export async function reorderChapter(id: number, order: number) {
  return request<Chapter>(`/api/chapters/${id}/reorder?new_order=${order}`, { method: 'PUT' });
}

// ==================== Characters ====================

export async function getCharacters(projectId: number) {
  return request<Character[]>(`/api/characters?project_id=${projectId}`);
}

export async function createCharacter(projectId: number, data: Partial<Character>) {
  return request<Character>(`/api/characters?project_id=${projectId}`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateCharacter(id: number, data: Partial<Character>) {
  return request<Character>(`/api/characters/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export async function deleteCharacter(id: number) {
  return request<void>(`/api/characters/${id}`, { method: 'DELETE' });
}

// ==================== Knowledge ====================

export async function getKnowledge(projectId?: number, category?: string) {
  let url = '/api/knowledge';
  const params = new URLSearchParams();
  if (projectId !== undefined) params.set('project_id', String(projectId));
  if (category) params.set('category', category);
  if (params.toString()) url += '?' + params;
  return request<KnowledgeItem[]>(url);
}

export async function createKnowledge(data: Partial<KnowledgeItem>) {
  return request<KnowledgeItem>('/api/knowledge', { method: 'POST', body: JSON.stringify(data) });
}

export async function updateKnowledge(id: number, data: Partial<KnowledgeItem>) {
  return request<KnowledgeItem>(`/api/knowledge/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export async function deleteKnowledge(id: number) {
  return request<void>(`/api/knowledge/${id}`, { method: 'DELETE' });
}

// ==================== Graph ====================

export async function getGraphNodes(projectId: number) {
  return request<GraphNode[]>(`/api/graph/nodes?project_id=${projectId}`);
}

export async function getGraphEdges(projectId: number) {
  return request<GraphEdge[]>(`/api/graph/edges?project_id=${projectId}`);
}

export async function createNode(projectId: number, data: Partial<GraphNode>) {
  return request<GraphNode>(`/api/graph/nodes?project_id=${projectId}`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateNode(id: number, data: Partial<GraphNode>) {
  return request<GraphNode>(`/api/graph/nodes/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export async function deleteNode(id: number) {
  return request<void>(`/api/graph/nodes/${id}`, { method: 'DELETE' });
}

export async function createEdge(data: Partial<GraphEdge>) {
  return request<GraphEdge>('/api/graph/edges', { method: 'POST', body: JSON.stringify(data) });
}

export async function deleteEdge(id: number) {
  return request<void>(`/api/graph/edges/${id}`, { method: 'DELETE' });
}

// ==================== AI ====================

export async function aiChat(projectId: number, message: string, chapterId?: number, context?: string) {
  return request<AIResponse>('/api/ai/chat', {
    method: 'POST',
    body: JSON.stringify({ project_id: projectId, chapter_id: chapterId, message, context }),
  });
}

export async function aiIdeation(projectId: number, prompt: string, mode: string = 'idea') {
  return request<AIResponse>('/api/ai/ideate', {
    method: 'POST',
    body: JSON.stringify({ project_id: projectId, prompt, mode }),
  });
}

export async function aiCheckConflict(projectId: number, chapterIds: number[]) {
  return request<AIResponse>('/api/ai/check-conflicts', {
    method: 'POST',
    body: JSON.stringify({ project_id: projectId, chapter_ids: chapterIds }),
  });
}

export async function aiPersonify(content: string, style: string = 'natural') {
  return request<AIResponse>('/api/ai/personify', {
    method: 'POST',
    body: JSON.stringify({ content, style }),
  });
}

export async function aiExtractFramework(projectId: number, chapterIds: number[]) {
  return request<AIResponse>('/api/ai/extract-framework', {
    method: 'POST',
    body: JSON.stringify({ project_id: projectId, chapter_ids: chapterIds }),
  });
}

export async function aiCopyrightCheck(projectId: number, content: string) {
  return request<AIResponse>('/api/ai/copyright-check', {
    method: 'POST',
    body: JSON.stringify({ project_id: projectId, content }),
  });
}

export async function aiStoryboard(chapterId: number, sceneCount: number = 4) {
  return request<AIResponse>('/api/ai/storyboard', {
    method: 'POST',
    body: JSON.stringify({ chapter_id: chapterId, scene_count: sceneCount }),
  });
}

// SSE stream helper for real-time AI chat
export async function aiChatStream(
  projectId: number,
  message: string,
  onChunk: (text: string) => void,
  onDone: (fullText: string) => void,
  onError?: (err: string) => void,
) {
  try {
    const res = await fetch('/api/ai/chat/stream', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ project_id: projectId, message }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const reader = res.body!.getReader();
    const decoder = new TextDecoder();
    let full = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const text = decoder.decode(value, { stream: true });
      // Parse SSE format: "data: {...}\n\n"
      text.split('\n').forEach(line => {
        if (line.startsWith('data: ')) {
          try {
            const json = JSON.parse(line.slice(6));
            if (json.type === 'chunk') {
              full += json.content;
              onChunk(json.content);
            } else if (json.type === 'done') {
              onDone(full);
            }
          } catch {}
        }
      });
    }
  } catch (e) {
    onError?.(e instanceof Error ? e.message : 'Unknown error');
  }
}

// ==================== Search ====================

export async function webSearch(query: string, maxResults: number = 10) {
  return request<SearchResult[]>('/api/search/web', {
    method: 'POST',
    body: JSON.stringify({ query, max_results: maxResults }),
  });
}

export async function historySearch(projectId: number, query: string) {
  const params = new URLSearchParams({ query });
  if (projectId !== undefined) params.set('project_id', String(projectId));
  return request<SearchResult[]>(`/api/search/history?${params}`);
}

// ==================== Publish ====================

export async function getSchedules(projectId: number) {
  return request<PublishSchedule[]>(`/api/publish/schedules?project_id=${projectId}`);
}

export async function createSchedule(projectId: number, data: Partial<PublishSchedule>) {
  return request<PublishSchedule>(`/api/publish/schedules?project_id=${projectId}`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function listPlatforms() {
  return request<{ platforms: { id: string; name: string }[] }>('/api/publish/platforms');
}

// ==================== Settings ====================

export interface SystemConfig {
  id?: number;
  key: string;
  value: string;
  category: string;
  description?: string;
}

export async function getSettings(category?: string) {
  const params = category ? `?category=${category}` : '';
  return request<SystemConfig[]>(`/api/settings${params}`);
}

export async function seedSettings() {
  return request<{ seeded: number }>('/api/settings/seed', { method: 'POST' });
}

export async function updateSetting(key: string, value: string) {
  return request<{ key: string; value: string }>(`/api/settings/${key}`, {
    method: 'PUT',
    body: JSON.stringify({ value }),
  });
}

export async function getLogs(lines: number = 100) {
  return request<{ lines: string[] }>(`/api/logs?lines=${lines}`);
}

export async function clearLogs() {
  return request<{ message: string }>('/api/log/clear', { method: 'POST' });
}

// ==================== Skills ====================

export interface Skill {
  id: string;
  name: string;
  description: string;
  icon?: string;
}

export async function getSkills() {
  return request<{ prebuilt: Skill[]; enabled_ids: string[] }>('/api/skills');
}

export async function getCustomSkills() {
  return request<{ id: number; key: string; name: string; description: string; url: string }[]>('/api/skills/custom');
}

export async function createCustomSkill(name: string, description: string = '', url: string = '') {
  const params = new URLSearchParams({ name, description, url });
  return request<{ key: string; name: string; description: string; url: string }>(
    `/api/skills/custom?${params}`, { method: 'POST' }
  );
}

export async function deleteCustomSkill(skillKey: string) {
  return request<void>(`/api/skills/custom/${skillKey}`, { method: 'DELETE' });
}

// ==================== MCP ====================

export interface MCPServer {
  id: number;
  key: string;
  name: string;
  url: string;
  description: string;
  status: string;
}

export async function getMCPServers() {
  return request<MCPServer[]>('/api/mcp/servers');
}

export async function createMCPServer(name: string, url: string, description: string = '') {
  return request<{ key: string; name: string; url: string; description: string }>(
    '/api/mcp/servers', {
      method: 'POST',
      body: JSON.stringify({ name, url, description }),
    }
  );
}

export async function updateMCPServer(serverKey: string, url?: string, description?: string) {
  return request<{ key: string; url: string; description: string }>(
    `/api/mcp/servers/${serverKey}`, {
      method: 'PUT',
      body: JSON.stringify({ url, description }),
    }
  );
}

export async function deleteMCPServer(serverKey: string) {
  return request<void>(`/api/mcp/servers/${serverKey}`, { method: 'DELETE' });
}

// ==================== AI Provider Test ====================

export interface ProviderTestRequest {
  provider_type: string;
  base_url?: string;
  api_key?: string;
  model?: string;
}

export interface ProviderTestResponse {
  success: boolean;
  error?: string;
  models?: string[];
}

export async function testAIConnection(data: ProviderTestRequest) {
  return request<ProviderTestResponse>('/api/ai/test-connection', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

// ==================== Types ====================

export interface Project {
  id: number;
  name: string;
  description?: string;
  genre?: string;
  status: string;
  outline?: string;
  world_building?: string;
  word_count?: number;
  created_at: string;
  updated_at: string;
}

export interface Chapter {
  id: number;
  project_id: number;
  title: string;
  content: string;
  order_num: number;
  word_count: number;
  status: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface Character {
  id: number;
  project_id: number;
  name: string;
  role: string;
  gender?: string;
  age?: string;
  appearance?: string;
  personality?: string;
  background?: string;
  relationships?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface KnowledgeItem {
  id: number;
  project_id?: number;
  title: string;
  content: string;
  category: string;
  tags?: string;
  created_at: string;
  updated_at: string;
}

export interface GraphNode {
  id: number;
  project_id: number;
  label: string;
  entity_type: string;
  data?: string;
  x?: number;
  y?: number;
  color?: string;
  created_at: string;
}

export interface GraphEdge {
  id: number;
  source_id: number;
  target_id: number;
  label: string;
  strength: number;
}

export interface AIResponse {
  content: string;
  provider: string;
  tokens_used?: number;
}

export interface SearchResult {
  id?: number;
  title: string;
  content: string;
  category?: string;
  project_id?: number;
  updated_at?: string;
}

export interface PublishSchedule {
  id: number;
  project_id: number;
  chapter_id: number;
  platform: string;
  scheduled_at: string;
  status: string;
  last_error?: string;
  created_at: string;
}

// ==================== Foreshadowing ====================

export interface Foreshadowing {
  id: number;
  project_id: number;
  chapter_id?: number;
  title: string;
  description: string;
  hint_detail: string;
  target_detail: string;
  category: string;
  severity: string;
  status: string;
  resolved_chapter_id?: number;
  resolved_note: string;
  created_at: string;
  updated_at: string;
}

export async function getForeshadowings(projectId: number, status?: string, category?: string) {
  let url = `/api/foreshadowings?project_id=${projectId}`;
  if (status) url += `&status=${status}`;
  if (category) url += `&category=${category}`;
  return request<Foreshadowing[]>(url);
}

export async function getForeshadowing(id: number) {
  return request<Foreshadowing>(`/api/foreshadowings/${id}`);
}

export async function createForeshadowing(projectId: number, data: Partial<Omit<Foreshadowing, 'id' | 'created_at' | 'updated_at'>>) {
  return request<Foreshadowing>(`/api/foreshadowings?project_id=${projectId}`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateForeshadowing(id: number, data: Partial<Omit<Foreshadowing, 'id' | 'created_at' | 'updated_at'>>) {
  return request<Foreshadowing>(`/api/foreshadowings/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteForeshadowing(id: number) {
  return request<void>(`/api/foreshadowings/${id}`, { method: 'DELETE' });
}

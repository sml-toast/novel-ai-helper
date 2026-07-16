/**知识图谱页面 - React Flow可视化**/

'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import {
  ReactFlow,
  Controls,
  Background,
  addEdge,
  useNodesState,
  useEdgesState,
  MarkerType,
  type Edge,
  type Node,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getGraphNodes, getGraphEdges, createNode, deleteNode, createEdge, deleteEdge, type GraphNode, type GraphEdge } from '@/lib/api-client';
import { GitBranch, Plus, Trash2, Link2 } from 'lucide-react';

const TYPE_COLORS: Record<string, string> = {
  character: '#8b5cf6',
  location: '#3b82f6',
  event: '#f59e0b',
  concept: '#10b981',
};

type NovelGraphNode = Node<{ label: string; entityType: string; color: string }>;
type NovelGraphEdge = Edge;

export default function GraphPage() {
  const params = useParams<{ id: string }>();
  const projectId = parseInt(params.id);
  const [nodes, setNodes, onNodesChange] = useNodesState<NovelGraphNode>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<NovelGraphEdge>([]);
  const [showAddNode, setShowAddNode] = useState(false);
  const [showAddEdge, setShowAddEdge] = useState(false);
  const [newNodeType, setNewNodeType] = useState('character');
  const [newNodeLabel, setNewNodeLabel] = useState('');
  const [edgeSource, setEdgeSource] = useState('');
  const [edgeTarget, setEdgeTarget] = useState('');
  const [edgeLabel, setEdgeLabel] = useState('');
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);

  useEffect(() => {
    Promise.all([getGraphNodes(projectId), getGraphEdges(projectId)]).then(([nodesData, edgesData]) => {
      setNodes(nodesData.map(n => ({
        id: String(n.id),
        position: { x: n.x ?? Math.random() * 400, y: n.y ?? Math.random() * 400 },
        data: { label: n.label, entityType: n.entity_type, color: n.color || TYPE_COLORS[n.entity_type] || '#6b7280' },
        style: { backgroundColor: (n.color || TYPE_COLORS[n.entity_type] || '#6b7280') + '20', borderColor: n.color || TYPE_COLORS[n.entity_type] || '#6b7280' },
      })));
      setEdges(edgesData.map(e => ({
        id: String(e.id),
        source: String(e.source_id),
        target: String(e.target_id),
        label: e.label,
        animated: true,
        markerEnd: { type: MarkerType.ArrowClosed, width: 20, height: 20 },
      })));
    }).catch(() => {});
  }, [projectId, setNodes, setEdges]);

  const onConnect = useCallback((params: any) => {
    setEdges(eds => addEdge({ ...params, animated: true, markerEnd: { type: MarkerType.ArrowClosed } }, eds));
  }, [setEdges]);

  async function handleAddNode() {
    if (!newNodeLabel.trim()) return;
    const node = await createNode(projectId, { label: newNodeLabel, entity_type: newNodeType });
    setNodes(n => [...n, {
      id: String(node.id),
      position: { x: 200 + Math.random() * 200, y: 200 + Math.random() * 200 },
      data: { label: node.label, entityType: node.entity_type, color: node.color || TYPE_COLORS[node.entity_type] || '#6b7280' },
      style: { backgroundColor: (node.color || TYPE_COLORS[node.entity_type] || '#6b7280') + '20', borderColor: node.color || TYPE_COLORS[node.entity_type] || '#6b7280' },
    }]);
    setShowAddNode(false);
    setNewNodeLabel('');
  }

  async function handleAddEdge() {
    if (!edgeSource || !edgeTarget || edgeSource === edgeTarget) return;
    await createEdge({ source_id: parseInt(edgeSource), target_id: parseInt(edgeTarget), label: edgeLabel });
    setEdges(eds => addEdge({
      id: `${edgeSource}-${edgeTarget}`,
      source: edgeSource,
      target: edgeTarget,
      label: edgeLabel,
      animated: true,
      markerEnd: { type: MarkerType.ArrowClosed },
    }, eds));
    setShowAddEdge(false);
    setEdgeSource('');
    setEdgeTarget('');
    setEdgeLabel('');
  }

  async function handleDeleteNode(nodeId: number) {
    await deleteNode(nodeId);
    setNodes(n => n.filter(nd => nd.id !== String(nodeId)));
    setEdges(e => e.filter(edg => edg.source !== String(nodeId) && edg.target !== String(nodeId)));
    setSelectedNode(null);
  }

  return (
    <div className="h-full flex flex-col">
      {/* Toolbar */}
      <div className="p-3 border-b bg-card flex items-center gap-3">
        <Button size="sm" onClick={() => setShowAddNode(true)}>
          <Plus className="h-4 w-4 mr-1" />
          添加节点
        </Button>
        <Button size="sm" variant="outline" onClick={() => setShowAddEdge(true)}>
          <Link2 className="h-4 w-4 mr-1" />
          添加连线
        </Button>
      </div>

      {/* Add Node Dialog */}
      {showAddNode && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <Card className="w-80">
            <CardHeader><CardTitle>添加节点</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <select className="w-full h-10 rounded-md border bg-background px-3 py-2 text-sm" value={newNodeType} onChange={e => setNewNodeType(e.target.value)}>
                <option value="character">角色</option>
                <option value="location">地点</option>
                <option value="event">事件</option>
                <option value="concept">概念</option>
              </select>
              <Input placeholder="节点名称" value={newNodeLabel} onChange={e => setNewNodeLabel(e.target.value)} />
              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => setShowAddNode(false)}>取消</Button>
                <Button onClick={handleAddNode}>添加</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Add Edge Dialog */}
      {showAddEdge && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <Card className="w-80">
            <CardHeader><CardTitle>添加连线</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <Input placeholder="源节点ID" type="number" value={edgeSource} onChange={e => setEdgeSource(e.target.value)} />
              <Input placeholder="目标节点ID" type="number" value={edgeTarget} onChange={e => setEdgeTarget(e.target.value)} />
              <Input placeholder="连线标签（如：朋友、敌人）" value={edgeLabel} onChange={e => setEdgeLabel(e.target.value)} />
              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => setShowAddEdge(false)}>取消</Button>
                <Button onClick={handleAddEdge}>添加</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Graph canvas */}
      <div className="flex-1">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onNodeClick={(_, node) => {
            setSelectedNode({ id: parseInt(node.id), project_id: projectId, label: node.data.label, entity_type: node.data.entityType, data: '{}', created_at: new Date().toISOString() });
          }}
          fitView
        >
          <Background />
          <Controls />
        </ReactFlow>
      </div>

      {/* Selected node info */}
      {selectedNode && (
        <Card className="m-4 max-w-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">{selectedNode.label}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-3">类型: {selectedNode.entity_type}</p>
            <div className="flex gap-2">
              <Button variant="destructive" size="sm" onClick={() => handleDeleteNode(selectedNode.id)}>
                <Trash2 className="h-3 w-3 mr-1" />
                删除
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setSelectedNode(null)}>关闭</Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

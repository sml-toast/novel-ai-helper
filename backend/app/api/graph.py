"""知识图谱路由 - 节点和边的CRUD"""

import logging
from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_session
from app.models.graph import GraphNode, GraphEdge
from app.schemas import (
    GraphNodeCreate,
    GraphNodeResponse,
    GraphEdgeCreate,
    GraphEdgeResponse,
)

router = APIRouter()

logger = logging.getLogger(__name__)



# ==================== Nodes ====================

@router.get("/nodes", response_model=List[GraphNodeResponse])
async def list_nodes(
    project_id: int = Query(...),
    session: AsyncSession = Depends(get_session),
):
    result = await session.execute(
        select(GraphNode)
        .where(GraphNode.project_id == project_id)
        .order_by(GraphNode.created_at)
    )
    return result.scalars().all()


@router.post("/nodes", response_model=GraphNodeResponse, status_code=201)
async def create_node(
    project_id: int = Query(...),
    data: GraphNodeCreate = ...,
    session: AsyncSession = Depends(get_session),
):
    """创建节点"""
    logger.info(f"[graph.create_node] project_id={project_id}, data={data.model_dump()}")
    node = GraphNode(project_id=project_id, **data.model_dump())
    session.add(node)
    await session.commit()
    await session.refresh(node)
    logger.info(f"[graph.create_node] Created node with id={node.id}")
    return node


@router.put("/nodes/{node_id}", response_model=GraphNodeResponse)
async def update_node(
    node_id: int,
    data: GraphNodeCreate,
    session: AsyncSession = Depends(get_session),
):
    node = await session.get(GraphNode, node_id)
    if not node:
        raise HTTPException(404, "Node not found")
    for key, val in data.model_dump(exclude_unset=True).items():
        setattr(node, key, val)
    await session.commit()
    await session.refresh(node)
    return node


@router.delete("/nodes/{node_id}", status_code=204)
async def delete_node(node_id: int, session: AsyncSession = Depends(get_session)):
    """删除节点"""
    logger.info(f"[graph.delete_node] node_id={node_id}")
    node = await session.get(GraphNode, node_id)
    if not node:
        logger.warning(f"[graph.delete_node] Node {node_id} not found")
        raise HTTPException(404, "Node not found")
    await session.delete(node)
    await session.commit()
    logger.info(f"[graph.delete_node] Deleted node {node_id}")


# ==================== Edges ====================

@router.get("/edges", response_model=List[GraphEdgeResponse])
async def list_edges(
    project_id: int = Query(...),
    session: AsyncSession = Depends(get_session),
):
    """返回指定项目的所有边"""
    result = await session.execute(
        select(GraphEdge)
        .join(GraphNode, GraphEdge.source_id == GraphNode.id)
        .where(GraphNode.project_id == project_id)
    )
    return result.scalars().all()


@router.post("/edges", response_model=GraphEdgeResponse, status_code=201)
async def create_edge(
    data: GraphEdgeCreate,
    session: AsyncSession = Depends(get_session),
):
    """创建边"""
    logger.info(f"[graph.create_edge] source_id={data.source_id}, target_id={data.target_id}, type={data.edge_type}")
    # Verify both nodes exist
    source = await session.get(GraphNode, data.source_id)
    target = await session.get(GraphNode, data.target_id)
    if not source or not target:
        logger.warning(f"[graph.create_edge] Source or target node not found")
        raise HTTPException(404, "Source or target node not found")
    if source.project_id != target.project_id:
        logger.warning(f"[graph.create_edge] Cross-project edge attempt: {source.project_id} vs {target.project_id}")
        raise HTTPException(400, "Cross-project edges not allowed")

    edge = GraphEdge(**data.model_dump())
    session.add(edge)
    await session.commit()
    await session.refresh(edge)
    logger.info(f"[graph.create_edge] Created edge with id={edge.id}")
    return edge


@router.delete("/edges/{edge_id}", status_code=204)
async def delete_edge(edge_id: int, session: AsyncSession = Depends(get_session)):
    """删除边"""
    logger.info(f"[graph.delete_edge] edge_id={edge_id}")
    edge = await session.get(GraphEdge, edge_id)
    if not edge:
        logger.warning(f"[graph.delete_edge] Edge {edge_id} not found")
        raise HTTPException(404, "Edge not found")
    await session.delete(edge)
    await session.commit()
    logger.info(f"[graph.delete_edge] Deleted edge {edge_id}")

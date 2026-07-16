"""GraphNode / GraphEdge 知识图谱模型"""

from datetime import datetime

from sqlalchemy import String, Text, DateTime, ForeignKey, Integer, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.session import Base


class GraphNode(Base):
    __tablename__ = "graph_nodes"

    id: Mapped[int] = mapped_column(primary_key=True)
    project_id: Mapped[int] = mapped_column(ForeignKey("projects.id"))
    label: Mapped[str] = mapped_column(String(200))
    entity_type: Mapped[str] = mapped_column(String(50))  # character, location, event, concept
    data: Mapped[str | None] = mapped_column(Text)  # JSON metadata
    x: Mapped[float | None] = mapped_column()  # canvas position
    y: Mapped[float | None] = mapped_column()
    color: Mapped[str | None] = mapped_column(String(20))  # visual override
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    project: Mapped["Project"] = relationship(back_populates="graph_nodes")
    edges_out: Mapped[list["GraphEdge"]] = relationship(
        back_populates="source_node",
        foreign_keys="GraphEdge.source_id",
        cascade="all, delete-orphan",
    )
    edges_in: Mapped[list["GraphEdge"]] = relationship(
        back_populates="target_node",
        foreign_keys="GraphEdge.target_id",
        cascade="all, delete-orphan",
    )


class GraphEdge(Base):
    __tablename__ = "graph_edges"

    id: Mapped[int] = mapped_column(primary_key=True)
    source_id: Mapped[int] = mapped_column(ForeignKey("graph_nodes.id"))
    target_id: Mapped[int] = mapped_column(ForeignKey("graph_nodes.id"))
    label: Mapped[str] = mapped_column(String(100))  # edge label (e.g., "loves", "opposes")
    strength: Mapped[float] = mapped_column(default=1.0)  # relationship strength

    source_node: Mapped["GraphNode"] = relationship(foreign_keys=[source_id], back_populates="edges_out")
    target_node: Mapped["GraphNode"] = relationship(foreign_keys=[target_id], back_populates="edges_in")


try:
    from app.models.project import Project  # noqa: F401
except ImportError:
    pass

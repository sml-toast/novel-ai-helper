"""角色 CRUD 路由"""

import logging
from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_session
from app.models.character import Character
from app.schemas import (
    CharacterCreate,
    CharacterUpdate,
    CharacterResponse,
)

router = APIRouter()

logger = logging.getLogger(__name__)



@router.get("", response_model=List[CharacterResponse])
async def list_characters(
    project_id: int = Query(...),
    session: AsyncSession = Depends(get_session),
):
    result = await session.execute(
        select(Character)
        .where(Character.project_id == project_id)
        .order_by(Character.name)
    )
    return result.scalars().all()


@router.post("", response_model=CharacterResponse, status_code=201)
async def create_character(
    project_id: int = Query(...),
    data: CharacterCreate = ...,
    session: AsyncSession = Depends(get_session),
):
    character = Character(project_id=project_id, **data.model_dump())
    session.add(character)
    await session.commit()
    await session.refresh(character)
    return character


@router.get("/{character_id}", response_model=CharacterResponse)
async def get_character(character_id: int, session: AsyncSession = Depends(get_session)):
    character = await session.get(Character, character_id)
    if not character:
        raise HTTPException(404, "Character not found")
    return character


@router.put("/{character_id}", response_model=CharacterResponse)
async def update_character(character_id: int, data: CharacterUpdate, session: AsyncSession = Depends(get_session)):
    character = await session.get(Character, character_id)
    if not character:
        raise HTTPException(404, "Character not found")
    for key, val in data.model_dump(exclude_unset=True).items():
        setattr(character, key, val)
    await session.commit()
    await session.refresh(character)
    return character


@router.delete("/{character_id}", status_code=204)
async def delete_character(character_id: int, session: AsyncSession = Depends(get_session)):
    character = await session.get(Character, character_id)
    if not character:
        raise HTTPException(404, "Character not found")
    await session.delete(character)
    await session.commit()

from datetime import UTC, datetime

from fastapi import HTTPException, status
from motor.motor_asyncio import AsyncIOMotorCollection

from app.database.mongodb import get_database
from app.schemas.task_schema import TaskCreate, TaskOut, TaskUpdate, object_id, serialize_task


def task_collection() -> AsyncIOMotorCollection:
    return get_database()["tasks"]


async def list_tasks() -> list[TaskOut]:
    cursor = task_collection().find().sort("created_at", -1)
    return [serialize_task(document) async for document in cursor]


async def create_task(payload: TaskCreate) -> TaskOut:
    now = datetime.now(UTC)
    document = {
        **payload.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    result = await task_collection().insert_one(document)
    created = await task_collection().find_one({"_id": result.inserted_id})
    return serialize_task(created)


async def get_task_or_404(task_id: str) -> dict:
    try:
        oid = object_id(task_id)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    task = await task_collection().find_one({"_id": oid})
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")
    return task


async def update_task(task_id: str, payload: TaskUpdate) -> TaskOut:
    task = await get_task_or_404(task_id)
    updates = payload.model_dump(exclude_unset=True)

    if updates:
        updates["updated_at"] = datetime.now(UTC)
        await task_collection().update_one({"_id": task["_id"]}, {"$set": updates})

    updated = await task_collection().find_one({"_id": task["_id"]})
    return serialize_task(updated)


async def delete_task(task_id: str) -> None:
    task = await get_task_or_404(task_id)
    await task_collection().delete_one({"_id": task["_id"]})

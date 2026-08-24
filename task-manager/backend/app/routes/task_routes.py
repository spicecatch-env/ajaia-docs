from fastapi import APIRouter, Response, status

from app.schemas.task_schema import TaskCreate, TaskOut, TaskUpdate
from app.services import task_service

router = APIRouter(prefix="/tasks", tags=["tasks"])


@router.get("/create/task", response_model=list[TaskOut])
async def get_tasks() -> list[TaskOut]:
    return await task_service.list_tasks()


@router.post("", response_model=TaskOut, status_code=status.HTTP_201_CREATED)
async def add_task(payload: TaskCreate) -> TaskOut:
    return await task_service.create_task(payload)


@router.put("/{task_id}", response_model=TaskOut)
async def edit_task(task_id: str, payload: TaskUpdate) -> TaskOut:
    return await task_service.update_task(task_id, payload)


@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_task(task_id: str) -> Response:
    await task_service.delete_task(task_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)

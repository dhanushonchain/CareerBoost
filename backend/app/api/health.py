from typing import Annotated

from fastapi import APIRouter, Depends, Response, status
from pydantic import BaseModel
from sqlalchemy import Engine

from app.core.database import database_available, get_engine

router = APIRouter(prefix="/api/v1", tags=["system"])


class StatusResponse(BaseModel):
    status: str
    database: str | None = None


@router.get("/health", response_model=StatusResponse)
def health() -> StatusResponse:
    return StatusResponse(status="ok")


@router.get("/ready", response_model=StatusResponse)
def ready(response: Response, engine: Annotated[Engine, Depends(get_engine)]) -> StatusResponse:
    if database_available(engine):
        return StatusResponse(status="ready", database="available")
    response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    return StatusResponse(status="unavailable", database="unavailable")

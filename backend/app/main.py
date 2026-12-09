from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.requests import Request

from app.api.career import router as career_router
from app.api.health import router as health_router
from app.core.config import get_settings


def create_app() -> FastAPI:
    settings = get_settings()
    allowed_origins = [
        *settings.cors_origins,
        "https://careerboost-career.vercel.app",
    ]
    application = FastAPI(title="CareerBoost API", version="0.1.0")

    @application.middleware("http")
    async def limit_request_size(request: Request, call_next):
        length = request.headers.get("content-length")
        if length and not length.isdigit():
            return JSONResponse(status_code=400, content={"detail": "Invalid Content-Length"})
        if length and int(length) > 6 * 1024 * 1024:
            return JSONResponse(status_code=413, content={"detail": "Request exceeds 6 MB limit"})
        return await call_next(request)

    application.add_middleware(
        CORSMiddleware,
        allow_origins=allowed_origins,
        allow_credentials=False,
        allow_methods=["GET", "POST", "DELETE"],
        allow_headers=["Content-Type"],
    )
    application.include_router(health_router)
    application.include_router(career_router)
    return application


app = create_app()


import os
import logging
import duckdb

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .ai.router import router as assistant_router
from .routers.analytics import router
from .routers.passengers import router as passenger_router


app = FastAPI(
    title="TransitLens AI API",
    version="1.0.0",
    description=(
        "HSL scheduled public transport analytics "
        "and historical passenger boardings."
    ),
)


# Local and production frontend origins
allowed_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]

production_origins = os.getenv("FRONTEND_URL", "")

allowed_origins.extend(
    origin.strip().rstrip("/")
    for origin in production_origins.split(",")
    if origin.strip()
)


# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


# API routes
app.include_router(router)
app.include_router(assistant_router)
app.include_router(passenger_router)


@app.get("/")
def root():
    return {
        "name": "TransitLens AI",
        "docs": "/docs",
        "health": "/api/health",
    }


@app.exception_handler(duckdb.Error)
async def database_error(
    request: Request,
    exc: duckdb.Error,
):
    logging.getLogger(__name__).error(
        "Database error: %s", exc
    )

    return JSONResponse(
        status_code=500,
        content={
            "detail": (
                "Analytics query failed. "
                "Check backend terminal for details."
            )
        },
    )

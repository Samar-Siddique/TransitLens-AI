from fastapi import FastAPI, Request
from .ai.router import router as assistant_router
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import duckdb
import logging
from .routers.analytics import router
from .routers.passengers import router as passenger_router
app = FastAPI(title='TransitLens AI API',version='1.0.0',description='HSL scheduled public transport analytics and historical passenger boardings.')
app.add_middleware(CORSMiddleware,allow_origins=['http://localhost:5173','http://127.0.0.1:5173','http://localhost:3000','http://127.0.0.1:3000'],allow_methods=['GET', 'POST'],allow_headers=['*'])
app.include_router(router)
app.include_router(assistant_router)
app.include_router(passenger_router)
@app.get('/')
def root(): return {'name':'TransitLens AI','docs':'/docs','health':'/api/health'}
@app.exception_handler(duckdb.Error)
async def database_error(request: Request, exc: duckdb.Error):
    logging.getLogger(__name__).error('Database error: %s',exc)
    return JSONResponse(status_code=500,content={'detail':'Analytics query failed. Check backend terminal for details.'})

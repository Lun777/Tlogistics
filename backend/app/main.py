from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import get_settings
from app.api.v1 import (
    auth,
    cargo_types,
    events,
    notifications,
    orders,
    requests,
    risks,
    tariffs,
    tracking,
    tasks,
    users,
    vehicle_types,
    vehicles,
)

settings = get_settings()
app = FastAPI(title=settings.app_name, debug=settings.debug)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", tags=["health"])
async def healthcheck() -> dict[str, str]:
    return {"status": "ok"}


app.include_router(auth.router)
app.include_router(cargo_types.router)
app.include_router(vehicle_types.router)
app.include_router(tariffs.router)
app.include_router(requests.router)
app.include_router(orders.router)
app.include_router(tracking.router)
app.include_router(tasks.router)
app.include_router(events.router)
app.include_router(notifications.router)
app.include_router(risks.router)
app.include_router(users.router)
app.include_router(vehicles.router)

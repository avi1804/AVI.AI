import asyncio
from fastapi import WebSocket

class ConnectionManager:
    def __init__(self):
        self.active_connections: dict[int, list[WebSocket]] = {}
        self.loop = None

    async def connect(self, websocket: WebSocket, dataset_id: int):
        await websocket.accept()
        if dataset_id not in self.active_connections:
            self.active_connections[dataset_id] = []
        self.active_connections[dataset_id].append(websocket)
        # Capture the running event loop
        if self.loop is None:
            self.loop = asyncio.get_running_loop()

    def disconnect(self, websocket: WebSocket, dataset_id: int):
        if dataset_id in self.active_connections:
            try:
                self.active_connections[dataset_id].remove(websocket)
            except ValueError:
                pass

    def broadcast_sync(self, dataset_id: int, message: dict):
        if dataset_id in self.active_connections and self.loop:
            for connection in self.active_connections[dataset_id]:
                try:
                    asyncio.run_coroutine_threadsafe(
                        connection.send_json(message), self.loop
                    )
                except Exception:
                    pass

manager = ConnectionManager()

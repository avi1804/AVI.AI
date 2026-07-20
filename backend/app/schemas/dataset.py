from pydantic import BaseModel
from typing import Optional, List, Any, Dict
from datetime import datetime

class DatasetResponse(BaseModel):
    id: int
    project_id: int
    name: str
    file_path: str
    file_size_bytes: int
    num_rows: Optional[int] = None
    num_columns: Optional[int] = None
    created_at: datetime

    class Config:
        from_attributes = True

class DatasetPreviewResponse(BaseModel):
    id: int
    name: str
    total_rows: int
    columns: List[str]
    data: List[Dict[str, Any]]

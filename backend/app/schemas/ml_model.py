from pydantic import BaseModel
from typing import Optional, Dict, Any
from datetime import datetime

class ModelTrainRequest(BaseModel):
    target_column: str

class MLModelResponse(BaseModel):
    id: int
    project_id: int
    dataset_id: int
    name: str
    target_column: str
    task_type: str
    algorithm: str
    metrics: Optional[Dict[str, Any]] = None
    feature_importance: Optional[Dict[str, float]] = None
    status: str
    created_at: datetime

    class Config:
        from_attributes = True

class PredictRequest(BaseModel):
    features: Dict[str, Any]

class PredictResponse(BaseModel):
    prediction: Any


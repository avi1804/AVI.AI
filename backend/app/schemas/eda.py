from pydantic import BaseModel
from typing import Dict, List, Any, Optional

class MissingValues(BaseModel):
    column: str
    missing_count: int
    missing_percentage: float

class FeatureDistribution(BaseModel):
    column: str
    type: str # 'numeric' or 'categorical'
    labels: List[str]
    counts: List[int]

class Correlation(BaseModel):
    feature_x: str
    feature_y: str
    value: float

class EDAResponse(BaseModel):
    dataset_id: int
    total_rows: int
    total_columns: int
    missing_values: List[MissingValues]
    distributions: List[FeatureDistribution]
    correlations: List[Correlation]

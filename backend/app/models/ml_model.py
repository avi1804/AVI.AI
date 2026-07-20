from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, JSON
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.database.base import Base

class MLModel(Base):
    __tablename__ = "ml_models"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False)
    dataset_id = Column(Integer, ForeignKey("datasets.id", ondelete="CASCADE"), nullable=False)
    
    name = Column(String(255), nullable=False)
    target_column = Column(String(255), nullable=False)
    task_type = Column(String(50), nullable=False) # 'classification' or 'regression'
    algorithm = Column(String(100), nullable=False) # e.g. 'RandomForest', 'XGBoost'
    
    metrics = Column(JSON, nullable=True)
    feature_importance = Column(JSON, nullable=True) # SHAP values
    file_path = Column(String(512), nullable=True)
    status = Column(String(50), default="training") # 'training', 'completed', 'failed'
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    project = relationship("Project", back_populates="models")
    dataset = relationship("Dataset")

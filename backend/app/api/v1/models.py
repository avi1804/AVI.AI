from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.responses import FileResponse, StreamingResponse
from sqlalchemy.orm import Session
from app.api import deps
from app.models.user import User
from app.schemas.ml_model import MLModelResponse, ModelTrainRequest, PredictRequest, PredictResponse
from app.services import model_service
from app.services.websocket_manager import manager
import threading

router = APIRouter()

@router.websocket("/ws/{dataset_id}")
async def websocket_training_endpoint(websocket: WebSocket, dataset_id: int):
    await manager.connect(websocket, dataset_id)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket, dataset_id)

@router.post("/datasets/{dataset_id}/train", response_model=MLModelResponse)
def train_model(
    dataset_id: int,
    request: ModelTrainRequest,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user),
):
    """
    Trigger AutoML training for a dataset on a specific target column.
    """
    try:
        from app.services.dataset_service import get_dataset_by_id
        dataset = get_dataset_by_id(db, dataset_id, current_user.id)
        if not dataset:
            raise HTTPException(status_code=404, detail="Dataset not found")

        def progress_callback(msg):
            manager.broadcast_sync(dataset_id, {"status": msg})

        # Run training in a separate thread so it doesn't block the event loop?
        # FastAPI handles normal def in a threadpool automatically. 
        # But to be safe, we let FastAPI's threadpool run this synchronous function.
        model = model_service.train_automl_model(
            db=db, 
            project_id=dataset.project_id, 
            dataset_id=dataset_id, 
            user_id=current_user.id, 
            target_column=request.target_column,
            progress_callback=progress_callback
        )
        if not model:
            raise HTTPException(status_code=500, detail="Failed to train model")
        return model
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Training failed: {str(e)}")

@router.get("/projects/{project_id}/models", response_model=list[MLModelResponse])
def get_models(
    project_id: int,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user),
):
    """
    Get all trained models for a project.
    """
    # Verify project
    from app.models.project import Project
    project = db.query(Project).filter(Project.id == project_id, Project.user_id == current_user.id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    return model_service.get_project_models(db, project_id)

@router.delete("/models/{model_id}")
def delete_model(
    model_id: int,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user),
):
    """
    Delete a trained model.
    """
    # Verify ownership indirectly
    from app.models.ml_model import MLModel
    from app.models.project import Project
    model = db.query(MLModel).filter(MLModel.id == model_id).first()
    if not model:
        raise HTTPException(status_code=404, detail="Model not found")
        
    project = db.query(Project).filter(Project.id == model.project_id, Project.user_id == current_user.id).first()
    if not project:
        raise HTTPException(status_code=403, detail="Not authorized")

    success = model_service.delete_model(db, model_id)
    if not success:
        raise HTTPException(status_code=404, detail="Model not found")
    return {"message": "Model deleted successfully"}

@router.get("/models/{model_id}/download")
def download_model(
    model_id: int,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user),
):
    """
    Download the trained .joblib model file.
    """
    from app.models.ml_model import MLModel
    from app.models.project import Project
    import os
    import io
    import zipfile
    
    model = db.query(MLModel).filter(MLModel.id == model_id).first()
    if not model:
        raise HTTPException(status_code=404, detail="Model not found")
        
    project = db.query(Project).filter(Project.id == model.project_id, Project.user_id == current_user.id).first()
    if not project:
        raise HTTPException(status_code=403, detail="Not authorized")

    if not model.file_path or not os.path.exists(model.file_path):
        raise HTTPException(status_code=404, detail="Model file not found on disk")
        
    exp_dir = os.path.dirname(model.file_path)
    pipeline_path = os.path.join(exp_dir, "preprocessing_pipeline.pkl")
    
    # Create an in-memory zip file
    zip_buffer = io.BytesIO()
    with zipfile.ZipFile(zip_buffer, "a", zipfile.ZIP_DEFLATED, False) as zip_file:
        # 1. Add model
        zip_file.write(model.file_path, "best_model.pkl")
        
        # 2. Add pipeline if it exists
        if os.path.exists(pipeline_path):
            zip_file.write(pipeline_path, "preprocessing_pipeline.pkl")
            
        # 3. Add requirements.txt
        requirements = (
            "scikit-learn>=1.2.0\n"
            "pandas>=1.5.0\n"
            "joblib>=1.2.0\n"
            "xgboost>=1.7.0\n"
            "catboost>=1.1.0\n"
            "lightgbm>=3.3.0\n"
        )
        zip_file.writestr("requirements.txt", requirements)
        
        # 4. Add predict.py script
        predict_script = f"""import joblib
import pandas as pd
import os

# Define paths
MODEL_PATH = "best_model.pkl"
PIPELINE_PATH = "preprocessing_pipeline.pkl"

def load_and_predict(input_data: dict):
    # Load model
    print("Loading {model.name} model...")
    model = joblib.load(MODEL_PATH)
    
    # Create DataFrame from input
    df = pd.DataFrame([input_data])
    
    # Load and apply preprocessing if exists
    if os.path.exists(PIPELINE_PATH):
        print("Applying preprocessing pipeline...")
        pipeline = joblib.load(PIPELINE_PATH)
        df_processed = pipeline.transform(df)
    else:
        df_processed = df
        
    # Make prediction
    print("Making prediction...")
    prediction = model.predict(df_processed)
    
    # Probabilities for classification
    if hasattr(model, "predict_proba"):
        probs = model.predict_proba(df_processed)
        return prediction[0], probs[0]
        
    return prediction[0], None

if __name__ == "__main__":
    # Example usage
    # Replace these keys with your actual dataset column names!
    sample_data = {{
        # "feature_1": 42.0,
        # "feature_2": "category_A"
    }}
    
    if not sample_data:
        print("Please edit predict.py and add sample data (based on your training dataset) to test the model!")
    else:
        pred, probs = load_and_predict(sample_data)
        print(f"\\nPrediction result: {{pred}}")
        if probs is not None:
            print(f"Probabilities: {{probs}}")
"""
        zip_file.writestr("predict.py", predict_script)
        
    # Seek to the beginning of the buffer
    zip_buffer.seek(0)
    
    # Return as streaming response
    return StreamingResponse(
        zip_buffer,
        media_type="application/zip",
        headers={"Content-Disposition": f"attachment; filename={model.name.replace(' ', '_').lower()}_bundle.zip"}
    )

@router.post("/models/{model_id}/predict", response_model=PredictResponse)
def predict(
    model_id: int,
    request: PredictRequest,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user),
):
    """
    Run inference using a trained model.
    """
    try:
        prediction = model_service.predict_model(db, model_id, current_user.id, request.features)
        return {"prediction": prediction}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction failed: {str(e)}")

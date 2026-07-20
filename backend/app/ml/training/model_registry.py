import os
import joblib
import json
from datetime import datetime

MODELS_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(__file__)))), "storage", "models")
os.makedirs(MODELS_DIR, exist_ok=True)

def save_experiment_results(
    project_id: int, 
    dataset_id: int, 
    best_model, 
    pipeline, 
    best_metrics: dict, 
    feature_importance: dict,
    all_models_results: list[dict]
) -> str:
    """
    Saves the best model, pipeline, and metadata to disk.
    Returns the path to the best model.
    """
    exp_dir = os.path.join(MODELS_DIR, f"proj_{project_id}_ds_{dataset_id}")
    os.makedirs(exp_dir, exist_ok=True)
    
    best_model_path = os.path.join(exp_dir, "best_model.pkl")
    pipeline_path = os.path.join(exp_dir, "preprocessing_pipeline.pkl")
    metrics_path = os.path.join(exp_dir, "metrics.json")
    fi_path = os.path.join(exp_dir, "feature_importance.json")
    exp_path = os.path.join(exp_dir, "experiment.json")
    
    # Save objects
    joblib.dump(best_model, best_model_path)
    joblib.dump(pipeline, pipeline_path)
    
    # Save metrics
    with open(metrics_path, "w") as f:
        json.dump(best_metrics, f, indent=4)
        
    # Save feature importance
    with open(fi_path, "w") as f:
        json.dump(feature_importance or {}, f, indent=4)
        
    # Save experiment overview
    exp_data = {
        "project_id": project_id,
        "dataset_id": dataset_id,
        "created_at": datetime.utcnow().isoformat(),
        "models_evaluated": [
            {
                "name": m["name"],
                "status": m["status"],
                "training_time": m.get("training_time"),
                "prediction_time": m.get("prediction_time")
            } for m in all_models_results
        ]
    }
    with open(exp_path, "w") as f:
        json.dump(exp_data, f, indent=4)
        
    return best_model_path

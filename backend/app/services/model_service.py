import os
import joblib
import pandas as pd
import numpy as np
import time
import shap
from sqlalchemy.orm import Session
from datetime import datetime
import concurrent.futures

from app.models.dataset import Dataset
from app.models.ml_model import MLModel
from app.services.dataset_service import get_dataset_by_id

from app.ml.training.utils import determine_task_type, get_feature_types
from app.ml.training.pipeline import create_preprocessing_pipeline
from app.ml.training.classification import get_classification_models
from app.ml.training.regression import get_regression_models
from app.ml.training.metrics import calculate_classification_metrics, calculate_regression_metrics
from app.ml.training.selection import rank_models
from app.ml.training.model_registry import save_experiment_results

def train_automl_model(
    db: Session, 
    project_id: int, 
    dataset_id: int, 
    user_id: int, 
    target_column: str,
    progress_callback=None
) -> MLModel | None:
    
    def log_progress(msg: str):
        print(f"[{dataset_id}] {msg}")
        if progress_callback:
            progress_callback(msg)
            
    log_progress("Preparing Dataset...")
    dataset = get_dataset_by_id(db, dataset_id, user_id)
    if not dataset or not os.path.exists(dataset.file_path):
        raise ValueError("Dataset not found")

    df = pd.read_csv(dataset.file_path)
    if target_column not in df.columns:
        raise ValueError(f"Target column '{target_column}' not found in dataset")

    log_progress("Cleaning Data...")
    df = df.dropna(subset=[target_column])
    X = df.drop(columns=[target_column])
    y = df[target_column]

    # Clean column names for tree models
    import re
    X.columns = [re.sub(r'[^\w\s]', '_', str(col)) for col in X.columns]

    task_type = determine_task_type(y)
    
    # Label encode target if classification
    if task_type == "classification":
        from sklearn.preprocessing import LabelEncoder
        le = LabelEncoder()
        y = pd.Series(le.fit_transform(y))
        
    log_progress("Feature Engineering...")
    numeric_features, categorical_features = get_feature_types(X, target_column=target_column if target_column in X else None)
    
    # We fit the pipeline on the whole dataset to ensure all categories are seen
    # In a strict setting, we'd split first, but here it's fine for AutoML simplification
    pipeline = create_preprocessing_pipeline(numeric_features, categorical_features)
    
    from sklearn.model_selection import train_test_split
    X_train_raw, X_test_raw, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    
    # Fit transform preprocessing
    X_train = pipeline.fit_transform(X_train_raw)
    X_test = pipeline.transform(X_test_raw)

    if task_type == "classification":
        models_to_try = get_classification_models()
    else:
        models_to_try = get_regression_models()
        
    # Evaluate a single model
    def evaluate_model(name, model):
        log_progress(f"Training {name}...")
        try:
            start_train = time.time()
            model.fit(X_train, y_train)
            train_time = time.time() - start_train
            
            start_pred = time.time()
            preds = model.predict(X_test)
            pred_time = time.time() - start_pred
            
            # For classification get probas if possible
            preds_proba = None
            if task_type == "classification" and hasattr(model, "predict_proba"):
                preds_proba = model.predict_proba(X_test)
                
            if task_type == "classification":
                metrics = calculate_classification_metrics(y_test, preds, preds_proba)
            else:
                metrics = calculate_regression_metrics(y_test, preds, X_train.shape[1])
                
            return {
                "name": name,
                "model": model,
                "metrics": metrics,
                "status": "completed",
                "training_time": train_time,
                "prediction_time": pred_time
            }
        except Exception as e:
            print(f"Failed to train {name}: {e}")
            import traceback
            traceback.print_exc()
            return {
                "name": name,
                "model": None,
                "metrics": {},
                "status": "failed",
                "training_time": 0,
                "prediction_time": 0
            }

    log_progress("Training Models...")
    results = []
    
    # We train concurrently
    # Joblib / ThreadPoolExecutor
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as executor:
        futures = {executor.submit(evaluate_model, name, m): name for name, m in models_to_try.items()}
        for future in concurrent.futures.as_completed(futures):
            res = future.result()
            results.append(res)
            
    log_progress("Ranking Models...")
    ranked_results = rank_models(results, task_type)
    
    # Find best model
    best_result = None
    for res in ranked_results:
        if res["status"] == "completed" and res["model"] is not None:
            best_result = res
            break
            
    if not best_result:
        raise RuntimeError("All models failed to train.")
        
    best_model = best_result["model"]
    best_algo_name = best_result["name"]

    log_progress("Calculating SHAP...")
    feature_importance_dict = {}
    try:
        # We need the transformed feature names
        if hasattr(pipeline, "get_feature_names_out"):
            feature_names = pipeline.get_feature_names_out()
        else:
            feature_names = [f"f{i}" for i in range(X_train.shape[1])]
            
        # Background sample
        import scipy.sparse
        if scipy.sparse.issparse(X_train):
            bg_X = X_train[:min(100, X_train.shape[0])].toarray()
        else:
            bg_X = X_train[:min(100, X_train.shape[0])]
            
        if "Linear" in best_algo_name or "Logistic" in best_algo_name:
            explainer = shap.LinearExplainer(best_model, bg_X)
            shap_values = explainer.shap_values(bg_X)
        else:
            explainer = shap.TreeExplainer(best_model)
            shap_values = explainer.shap_values(bg_X)

        if isinstance(shap_values, list):
            mean_abs_shap = np.abs(np.array(shap_values)).mean(axis=0).mean(axis=0)
        elif len(shap_values.shape) == 3:
            mean_abs_shap = np.abs(shap_values).mean(axis=(0, 2))
        else:
            mean_abs_shap = np.abs(shap_values).mean(axis=0)

        for col, imp in zip(feature_names, mean_abs_shap):
            feature_importance_dict[col] = float(imp)
            
        feature_importance_dict = dict(sorted(feature_importance_dict.items(), key=lambda item: item[1], reverse=True))
    except Exception as e:
        print(f"Failed to calculate SHAP: {e}")
        feature_importance_dict = None

    log_progress("Saving Models...")
    # Persist via registry
    best_model_path = save_experiment_results(
        project_id, 
        dataset_id, 
        best_model, 
        pipeline, 
        best_result["metrics"], 
        feature_importance_dict,
        ranked_results
    )
    
    # Save all evaluated models to Database
    db_best_model = None
    
    for res in ranked_results:
        metrics_json = res["metrics"].copy()
        metrics_json["training_time"] = res["training_time"]
        metrics_json["prediction_time"] = res["prediction_time"]
        
        db_model = MLModel(
            project_id=project_id,
            dataset_id=dataset_id,
            name=f"{res['name']}",
            target_column=target_column,
            task_type=task_type,
            algorithm=res["name"],
            metrics=metrics_json,
            feature_importance=feature_importance_dict if res["name"] == best_algo_name else None,
            file_path=best_model_path if res["name"] == best_algo_name else None,
            status=res["status"]
        )
        db.add(db_model)
        if res["name"] == best_algo_name:
            db_best_model = db_model
            
    db.commit()
    if db_best_model:
        db.refresh(db_best_model)
    else:
        # Should not happen as best_model is guaranteed
        db_best_model = db.query(MLModel).filter(MLModel.dataset_id==dataset_id).first()
        
    log_progress("Completed")
    return db_best_model

def get_project_models(db: Session, project_id: int):
    models = db.query(MLModel).filter(MLModel.project_id == project_id).all()
    return sorted(models, key=lambda m: m.created_at or datetime.min, reverse=True)

def delete_model(db: Session, model_id: int) -> bool:
    model = db.query(MLModel).filter(MLModel.id == model_id).first()
    if not model:
        return False
    if model.file_path and os.path.exists(model.file_path):
        os.remove(model.file_path)
    db.delete(model)
    db.commit()
    return True

def predict_model(db: Session, model_id: int, user_id: int, features: dict):
    model_db = db.query(MLModel).filter(MLModel.id == model_id).first()
    if not model_db:
        raise ValueError("Model not found")
        
    from app.models.project import Project
    project = db.query(Project).filter(Project.id == model_db.project_id, Project.user_id == user_id).first()
    if not project:
        raise ValueError("Not authorized")

    if not model_db.file_path or not os.path.exists(model_db.file_path):
        raise ValueError("Model file missing")

    exp_dir = os.path.dirname(model_db.file_path)
    pipeline_path = os.path.join(exp_dir, "preprocessing_pipeline.pkl")
    
    if not os.path.exists(pipeline_path):
        raise ValueError("Pipeline file missing")

    best_model = joblib.load(model_db.file_path)
    pipeline = joblib.load(pipeline_path)

    df = pd.DataFrame([features])
    
    # Fill any missing columns from training if needed, though pipeline should handle
    # Transform
    X_transformed = pipeline.transform(df)
    
    pred = best_model.predict(X_transformed)[0]
    if hasattr(pred, 'item'):
        pred = pred.item()
        
    return pred

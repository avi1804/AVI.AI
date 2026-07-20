import numpy as np
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score,
    roc_auc_score, log_loss, confusion_matrix,
    r2_score, mean_absolute_error, mean_squared_error, mean_absolute_percentage_error
)

def calculate_classification_metrics(y_true, y_pred, y_pred_proba=None) -> dict:
    """Calculate standard classification metrics."""
    # We use macro average to handle multi-class cases automatically if they arise
    unique_classes = np.unique(y_true)
    is_multiclass = len(unique_classes) > 2

    metrics = {
        "accuracy": float(accuracy_score(y_true, y_pred)),
        "precision": float(precision_score(y_true, y_pred, average='macro', zero_division=0)),
        "recall": float(recall_score(y_true, y_pred, average='macro', zero_division=0)),
        "f1": float(f1_score(y_true, y_pred, average='macro', zero_division=0)),
    }

    if y_pred_proba is not None:
        try:
            if is_multiclass:
                metrics["roc_auc"] = float(roc_auc_score(y_true, y_pred_proba, multi_class='ovr'))
                metrics["log_loss"] = float(log_loss(y_true, y_pred_proba))
            else:
                # Binary classification
                metrics["roc_auc"] = float(roc_auc_score(y_true, y_pred_proba[:, 1]))
                metrics["log_loss"] = float(log_loss(y_true, y_pred_proba))
        except Exception:
            metrics["roc_auc"] = None
            metrics["log_loss"] = None

    try:
        metrics["confusion_matrix"] = confusion_matrix(y_true, y_pred).tolist()
    except Exception:
        metrics["confusion_matrix"] = None

    return metrics

def calculate_regression_metrics(y_true, y_pred, num_features: int) -> dict:
    """Calculate standard regression metrics."""
    n = len(y_true)
    r2 = float(r2_score(y_true, y_pred))
    
    # Adjusted R2 formula
    if n > num_features + 1:
        adj_r2 = 1 - (1 - r2) * (n - 1) / (n - num_features - 1)
    else:
        adj_r2 = r2
        
    metrics = {
        "r2": r2,
        "adj_r2": float(adj_r2),
        "mae": float(mean_absolute_error(y_true, y_pred)),
        "mse": float(mean_squared_error(y_true, y_pred)),
        "rmse": float(np.sqrt(mean_squared_error(y_true, y_pred))),
        "mape": float(mean_absolute_percentage_error(y_true, y_pred))
    }
    return metrics

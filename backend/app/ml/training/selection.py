def rank_classification_models(models_results: list[dict]) -> list[dict]:
    """
    Ranks classification models.
    Primary: F1 Score (desc)
    Secondary: ROC AUC (desc)
    Tertiary: Accuracy (desc)
    """
    def sort_key(model_result):
        m = model_result.get("metrics", {})
        if not m:
            return (-float('inf'), -float('inf'), -float('inf'))
        f1 = m.get("f1", -float('inf'))
        roc = m.get("roc_auc", -float('inf')) or -float('inf')
        acc = m.get("accuracy", -float('inf'))
        return (f1, roc, acc)

    return sorted(models_results, key=sort_key, reverse=True)

def rank_regression_models(models_results: list[dict]) -> list[dict]:
    """
    Ranks regression models.
    Primary: Highest R² (desc)
    Secondary: Lowest RMSE (asc -> we use negative for descending sort)
    Tertiary: Lowest MAE (asc -> we use negative for descending sort)
    """
    def sort_key(model_result):
        m = model_result.get("metrics", {})
        if not m:
            return (-float('inf'), -float('inf'), -float('inf'))
        r2 = m.get("r2", -float('inf'))
        rmse = m.get("rmse", float('inf'))
        mae = m.get("mae", float('inf'))
        # Using negative for rmse and mae so that higher values in sort_key mean better rank
        return (r2, -rmse, -mae)

    return sorted(models_results, key=sort_key, reverse=True)

def rank_models(models_results: list[dict], task_type: str) -> list[dict]:
    if task_type == "classification":
        return rank_classification_models(models_results)
    else:
        return rank_regression_models(models_results)

import pandas as pd

def determine_task_type(series: pd.Series) -> str:
    """Detect if task is classification or regression based on target column."""
    if pd.api.types.is_numeric_dtype(series):
        unique_vals = series.nunique()
        # If it's numeric but has very few unique values, it might be classification
        if unique_vals < 20:
            return "classification"
        return "regression"
    return "classification"

def get_feature_types(df: pd.DataFrame, target_column: str = None) -> tuple[list[str], list[str]]:
    """Separates features into categorical and numeric."""
    features = df.drop(columns=[target_column]) if target_column and target_column in df.columns else df
    numeric_features = features.select_dtypes(include=['int64', 'float64']).columns.tolist()
    categorical_features = features.select_dtypes(include=['object', 'category', 'bool']).columns.tolist()
    return numeric_features, categorical_features

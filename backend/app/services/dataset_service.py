import os
import shutil
import numpy as np
import pandas as pd
from typing import List, Dict, Any, Tuple
from sqlalchemy.orm import Session
from fastapi import UploadFile
from app.models.dataset import Dataset
from app.models.project import Project

UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "storage", "datasets")
os.makedirs(UPLOAD_DIR, exist_ok=True)

def get_datasets(db: Session, project_id: int, user_id: int):
    # Verify project belongs to user
    project = db.query(Project).filter(Project.id == project_id, Project.user_id == user_id).first()
    if not project:
        return None
    return db.query(Dataset).filter(Dataset.project_id == project_id).order_by(Dataset.created_at.desc()).all()

def get_dataset_by_id(db: Session, dataset_id: int, user_id: int) -> Dataset | None:
    dataset = db.query(Dataset).filter(Dataset.id == dataset_id).first()
    if not dataset:
        return None
    
    # Verify project belongs to user
    project = db.query(Project).filter(Project.id == dataset.project_id, Project.user_id == user_id).first()
    if not project:
        return None
    return dataset

def upload_dataset(db: Session, project_id: int, user_id: int, file: UploadFile) -> Dataset | None:
    # Verify project belongs to user
    project = db.query(Project).filter(Project.id == project_id, Project.user_id == user_id).first()
    if not project:
        return None

    file_ext = os.path.splitext(file.filename)[1].lower()
    if file_ext != ".csv":
        raise ValueError("Only CSV files are supported")

    # Save file
    safe_filename = f"proj_{project_id}_{file.filename}"
    file_path = os.path.join(UPLOAD_DIR, safe_filename)
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    file_size_bytes = os.path.getsize(file_path)

    # Extract metadata with pandas
    try:
        df = pd.read_csv(file_path)
        num_rows, num_columns = df.shape
    except Exception as e:
        os.remove(file_path)
        raise ValueError(f"Failed to parse CSV file: {str(e)}")

    # Save to database
    db_dataset = Dataset(
        project_id=project_id,
        name=file.filename,
        file_path=file_path,
        file_size_bytes=file_size_bytes,
        num_rows=num_rows,
        num_columns=num_columns
    )
    db.add(db_dataset)
    db.commit()
    db.refresh(db_dataset)
    
    return db_dataset

def get_dataset_preview(db: Session, dataset_id: int, user_id: int, page: int = 1, page_size: int = 10) -> Tuple[List[str], List[Dict[str, Any]], int]:
    dataset = get_dataset_by_id(db, dataset_id, user_id)
    if not dataset or not os.path.exists(dataset.file_path):
        return [], [], 0

    try:
        # Load just the needed rows
        skiprows = range(1, (page - 1) * page_size + 1) if page > 1 else None
        df = pd.read_csv(dataset.file_path, skiprows=skiprows, nrows=page_size)
        
        # If we skipped rows, we need to read the headers from the first row and apply them
        if skiprows:
            header_df = pd.read_csv(dataset.file_path, nrows=0)
            df.columns = header_df.columns

        # Replace NaN with None for JSON serialization
        df = df.where(pd.notnull(df), None)
        
        columns = df.columns.tolist()
        data = df.to_dict(orient="records")
        total_rows = dataset.num_rows
        
        return columns, data, total_rows
    except Exception as e:
        print(f"Error previewing dataset: {e}")
        return [], [], 0

def delete_dataset(db: Session, dataset_id: int, user_id: int) -> bool:
    dataset = get_dataset_by_id(db, dataset_id, user_id)
    if not dataset:
        return False
    
    # Remove file from disk
    if os.path.exists(dataset.file_path):
        try:
            os.remove(dataset.file_path)
        except Exception as e:
            print(f"Failed to delete file {dataset.file_path}: {e}")
            
    # Remove from DB
    db.delete(dataset)
    db.commit()
    return True

def generate_eda(db: Session, dataset_id: int, user_id: int) -> Dict[str, Any] | None:
    dataset = get_dataset_by_id(db, dataset_id, user_id)
    if not dataset or not os.path.exists(dataset.file_path):
        return None

    try:
        df = pd.read_csv(dataset.file_path)
        
        # 1. Missing Values
        missing_counts = df.isnull().sum()
        total_rows = len(df)
        missing_values = []
        for col, count in missing_counts.items():
            missing_values.append({
                "column": col,
                "missing_count": int(count),
                "missing_percentage": float(count / total_rows) * 100 if total_rows > 0 else 0.0
            })

        # 2. Feature Distributions
        distributions = []
        for col in df.columns:
            # Check if numeric
            if pd.api.types.is_numeric_dtype(df[col]):
                # Drop NA for histogram
                col_data = df[col].dropna()
                if not col_data.empty:
                    # using numpy histogram
                    counts, bins = np.histogram(col_data, bins=min(20, len(col_data.unique())))
                    # Create labels like "0.0 - 1.5"
                    labels = [f"{bins[i]:.2f} - {bins[i+1]:.2f}" for i in range(len(bins)-1)]
                    distributions.append({
                        "column": col,
                        "type": "numeric",
                        "labels": labels,
                        "counts": counts.tolist()
                    })
            else:
                # Categorical
                val_counts = df[col].value_counts(dropna=True).head(20) # Top 20 to avoid massive payloads
                distributions.append({
                    "column": col,
                    "type": "categorical",
                    "labels": val_counts.index.astype(str).tolist(),
                    "counts": val_counts.values.tolist()
                })

        # 3. Correlation Matrix (Numeric only)
        numeric_df = df.select_dtypes(include=[np.number])
        correlations = []
        if not numeric_df.empty:
            corr_matrix = numeric_df.corr()
            for i in range(len(corr_matrix.columns)):
                for j in range(len(corr_matrix.columns)):
                    val = corr_matrix.iloc[i, j]
                    # skip self correlation and NaN
                    if pd.notna(val):
                        correlations.append({
                            "feature_x": corr_matrix.columns[i],
                            "feature_y": corr_matrix.columns[j],
                            "value": float(val)
                        })

        return {
            "dataset_id": dataset.id,
            "total_rows": total_rows,
            "total_columns": len(df.columns),
            "missing_values": missing_values,
            "distributions": distributions,
            "correlations": correlations
        }
    except Exception as e:
        print(f"Error generating EDA: {e}")
        return None

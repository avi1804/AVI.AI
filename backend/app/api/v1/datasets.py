from typing import List
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Query
from sqlalchemy.orm import Session
from app.api import deps
from app.models.user import User
from app.schemas.dataset import DatasetResponse, DatasetPreviewResponse
from app.schemas.eda import EDAResponse
from app.services import dataset_service

router = APIRouter()

@router.get("/projects/{project_id}/datasets", response_model=List[DatasetResponse])
def get_datasets(
    project_id: int,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user),
):
    """
    Get all datasets for a project.
    """
    datasets = dataset_service.get_datasets(db=db, project_id=project_id, user_id=current_user.id)
    if datasets is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return datasets


@router.post("/projects/{project_id}/datasets", response_model=DatasetResponse)
def upload_dataset(
    project_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user),
):
    """
    Upload a new dataset CSV file.
    """
    try:
        dataset = dataset_service.upload_dataset(db=db, project_id=project_id, user_id=current_user.id, file=file)
        if not dataset:
            raise HTTPException(status_code=404, detail="Project not found")
        return dataset
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to upload dataset: {str(e)}")


@router.get("/datasets/{dataset_id}/preview", response_model=DatasetPreviewResponse)
def preview_dataset(
    dataset_id: int,
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user),
):
    """
    Get a paginated preview of the dataset.
    """
    columns, data, total_rows = dataset_service.get_dataset_preview(
        db=db, dataset_id=dataset_id, user_id=current_user.id, page=page, page_size=page_size
    )
    
    # We still want to return the dataset name/info, so fetch dataset
    dataset = dataset_service.get_dataset_by_id(db, dataset_id, current_user.id)
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")
        
    return DatasetPreviewResponse(
        id=dataset.id,
        name=dataset.name,
        total_rows=total_rows,
        columns=columns,
        data=data
    )


@router.get("/datasets/{dataset_id}/eda", response_model=EDAResponse)
def get_dataset_eda(
    dataset_id: int,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user),
):
    """
    Generate and retrieve Exploratory Data Analysis (EDA) for a dataset.
    """
    eda_data = dataset_service.generate_eda(db=db, dataset_id=dataset_id, user_id=current_user.id)
    if not eda_data:
        raise HTTPException(status_code=404, detail="Dataset not found or EDA generation failed")
    
    return eda_data


@router.delete("/datasets/{dataset_id}")
def delete_dataset(
    dataset_id: int,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user),
):
    """
    Delete a dataset.
    """
    success = dataset_service.delete_dataset(db=db, dataset_id=dataset_id, user_id=current_user.id)
    if not success:
        raise HTTPException(status_code=404, detail="Dataset not found")
    return {"message": "Dataset deleted successfully"}

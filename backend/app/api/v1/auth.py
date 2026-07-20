from datetime import timedelta
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from app.core.config import settings
from app.core.security import create_access_token, verify_password
from app.database.session import get_db
from app.models.user import User
from app.schemas.user import UserCreate, UserResponse, UserUpdate
from app.schemas.token import Token, GoogleAuthRequest
from google.oauth2 import id_token
from google.auth.transport import requests
import uuid
from app.models.project import Project
from app.models.dataset import Dataset
from app.models.ml_model import MLModel
from app.services.user_service import get_user_by_email, create_user, update_user
from app.api.deps import get_current_user

router = APIRouter()

@router.post("/signup", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def signup(user_in: UserCreate, db: Session = Depends(get_db)):
    user = get_user_by_email(db, email=user_in.email)
    if user:
        raise HTTPException(
            status_code=400,
            detail="The user with this email already exists in the system.",
        )
    user = create_user(db, user_in)
    return user

@router.post("/login", response_model=Token)
def login(db: Session = Depends(get_db), form_data: OAuth2PasswordRequestForm = Depends()):
    user = get_user_by_email(db, email=form_data.username)
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(status_code=400, detail="Incorrect email or password")
    elif not user.is_active:
        raise HTTPException(status_code=400, detail="Inactive user")
    
    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        subject=user.id, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer"}

import requests as http_requests

@router.post("/google", response_model=Token)
def google_login(request: GoogleAuthRequest, db: Session = Depends(get_db)):
    try:
        # Verify the access token with Google's userinfo endpoint
        user_info_url = "https://www.googleapis.com/oauth2/v3/userinfo"
        response = http_requests.get(
            user_info_url,
            headers={"Authorization": f"Bearer {request.token}"}
        )
        
        if response.status_code != 200:
            raise ValueError(f"Failed to verify access token: {response.text}")
            
        idinfo = response.json()
        
        email = idinfo['email']
        name = idinfo.get('name', '')
        
        user = get_user_by_email(db, email=email)
        
        if not user:
            # Create user if they don't exist
            random_password = str(uuid.uuid4())
            user_in = UserCreate(
                email=email,
                password=random_password,
                full_name=name
            )
            user = create_user(db, user_in)
            
        elif not user.is_active:
            raise HTTPException(status_code=400, detail="Inactive user")

        # Generate JWT token
        access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
        access_token = create_access_token(
            subject=user.id, expires_delta=access_token_expires
        )
        return {"access_token": access_token, "token_type": "bearer"}
        
    except Exception as e:
        # Invalid token or request failure
        print(f"Google token verification failed: {str(e)}")
        raise HTTPException(status_code=401, detail=f"Invalid authentication credentials: {str(e)}")

@router.get("/check-email")
def check_email(email: str, db: Session = Depends(get_db)):
    user = get_user_by_email(db, email=email)
    return {"exists": user is not None}

@router.get("/me", response_model=UserResponse)
def read_users_me(current_user: User = Depends(get_current_user)):
    return current_user

@router.get("/me/stats")
def read_user_stats(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    projects_count = db.query(Project).filter(Project.user_id == current_user.id).count()
    datasets_count = db.query(Dataset).join(Project).filter(Project.user_id == current_user.id).count()
    models_count = db.query(MLModel).join(Project).filter(Project.user_id == current_user.id).count()
    
    return {
        "total_projects": projects_count,
        "total_datasets": datasets_count,
        "total_models": models_count
    }

@router.patch("/me/onboarding", response_model=UserResponse)
def update_user_onboarding(
    update_data: UserUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    update_dict = update_data.model_dump(exclude_unset=True)
    if "password" in update_dict:
        from app.core.security import get_password_hash
        update_dict["hashed_password"] = get_password_hash(update_dict.pop("password"))
        
    return update_user(db, current_user, update_dict)

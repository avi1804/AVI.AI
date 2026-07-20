from sqlalchemy.orm import Session
from sqlalchemy import or_
from app.models.project import Project
from app.schemas.project import ProjectCreate, ProjectUpdate

def get_projects(db: Session, user_id: int, search: str = None):
    query = db.query(Project).filter(Project.user_id == user_id)
    if search:
        query = query.filter(Project.name.ilike(f"%{search}%"))
    return query.order_by(Project.created_at.desc()).all()

def get_project_by_id(db: Session, project_id: int, user_id: int) -> Project | None:
    return db.query(Project).filter(Project.id == project_id, Project.user_id == user_id).first()

def create_project(db: Session, project: ProjectCreate, user_id: int) -> Project:
    db_project = Project(
        name=project.name,
        description=project.description,
        user_id=user_id
    )
    db.add(db_project)
    db.commit()
    db.refresh(db_project)
    return db_project

def update_project(db: Session, project_id: int, user_id: int, project_update: ProjectUpdate) -> Project | None:
    db_project = get_project_by_id(db, project_id, user_id)
    if not db_project:
        return None
    
    update_data = project_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_project, key, value)
        
    db.commit()
    db.refresh(db_project)
    return db_project

def delete_project(db: Session, project_id: int, user_id: int) -> bool:
    db_project = get_project_by_id(db, project_id, user_id)
    if not db_project:
        return False
    
    db.delete(db_project)
    db.commit()
    return True

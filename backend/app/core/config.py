import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "AutoML Studio"
    API_V1_STR: str = "/api/v1"
    
    # Auth
    SECRET_KEY: str = "super_secret_key_change_in_production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30 * 24 * 60 # 30 days
    GOOGLE_CLIENT_ID: str = ""
    
    # Database
    DATABASE_URL: str = "sqlite:///./automl_studio.db"
    
    @property
    def SQLALCHEMY_DATABASE_URI(self) -> str:
        return self.DATABASE_URL
        
    class Config:
        env_file = ".env"

settings = Settings()

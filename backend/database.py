import os
from contextlib import contextmanager

# pyrefly: ignore [missing-import]
from sqlalchemy import create_engine
# pyrefly: ignore [missing-import]
from sqlalchemy.orm import sessionmaker, scoped_session

from models import Base

# Load the database URL from environment variable. Example: postgresql://user:password@host:5432/dbname
# Fallback to a SQLite file for local development if not set.
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./healthcare.db")

engine = create_engine(DATABASE_URL, echo=False, future=True)

# Create a configured "Session" class
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Scoped session for thread safety
Session = scoped_session(SessionLocal)

# Initialize tables if they don't exist (gracefully handle connection issues)
try:
    Base.metadata.create_all(bind=engine)
except Exception as db_err:
    print(f"Warning: Database initialization failed: {db_err}")
    print("Please make sure DATABASE_URL is correct and the database server is running.")

@contextmanager
def get_db():
    """Provide a transactional scoped session."""
    db = Session()
    try:
        yield db
        db.commit()
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()

def init_db():
    """Create all tables. For PostgreSQL this ensures metadata is applied."""
    Base.metadata.create_all(bind=engine)

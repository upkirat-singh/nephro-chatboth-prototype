# pyrefly: ignore [missing-import]
from sqlalchemy import Column, Integer, String, Text, DateTime, func
# pyrefly: ignore [missing-import]
from sqlalchemy.orm import declarative_base
import datetime  # Added for Contact timestamp default
Base = declarative_base()

class Service(Base):
    __tablename__ = "services"
    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String, nullable=False)
    description = Column(Text, nullable=False)
    eligibility = Column(String, nullable=False)
    contact_info = Column(String, nullable=False)

class Clinic(Base):
    __tablename__ = "clinics"
    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String, nullable=False)
    address = Column(String, nullable=False)
    city = Column(String, nullable=False)
    phone = Column(String, nullable=False)

class Job(Base):
    __tablename__ = "jobs"
    id = Column(Integer, primary_key=True, autoincrement=True)
    title = Column(String, nullable=False)
    department = Column(String, nullable=False)
    description = Column(Text, nullable=False)
    eligibility = Column(String, nullable=False)
    application_link = Column(String, nullable=False)

class Insurance(Base):
    __tablename__ = "insurance"
    id = Column(Integer, primary_key=True, autoincrement=True)
    provider_name = Column(String, nullable=False)
    plan_name = Column(String, nullable=False)
    coverage_details = Column(Text, nullable=False)

class Feedback(Base):
    __tablename__ = "feedback"
    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String, nullable=False)
    email = Column(String, nullable=False)
    phone = Column(String)
    feedback = Column(Text, nullable=False)
    created_at = Column(DateTime, server_default=func.now())

class FAQ(Base):
    __tablename__ = "faqs"
    id = Column(Integer, primary_key=True, autoincrement=True)
    question = Column(Text, nullable=False)
    answer = Column(Text, nullable=False)
    category = Column(String, nullable=False)

# New model for storing contact information after inquiry
class ContactInfo(Base):
    __tablename__ = "contacts"
    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String, nullable=False)
    phone = Column(String, nullable=False)
    request_type = Column(String, nullable=False)  # e.g., "clinic" or "service"
    created_at = Column(DateTime, server_default=func.now())

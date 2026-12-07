import datetime
from sqlalchemy import Boolean, Column, DateTime, Float, Integer, String, Text, create_engine, inspect, text
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

from config import DATABASE_URL

DB_URL = DATABASE_URL

_connect_args = {"check_same_thread": False} if DB_URL.startswith("sqlite") else {}
engine = create_engine(DB_URL, connect_args=_connect_args)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


class ScanRecord(Base):
    __tablename__ = "scan_records"

    id = Column(Integer, primary_key=True, index=True)
    url = Column(String, index=True)
    status = Column(String)  # "Legitimate" or "Phishing"
    risk_level = Column(String)  # "Low", "Medium", "High", "Critical"
    confidence_score = Column(Float)
    phishing_probability = Column(Float)
    features_json = Column(Text)
    warnings_json = Column(Text)
    scanned_at = Column(DateTime, default=datetime.datetime.utcnow)


class ThreatDomain(Base):
    __tablename__ = "threat_domains"

    id = Column(Integer, primary_key=True, index=True)
    domain = Column(String, unique=True, index=True)
    threat_category = Column(String)
    risk_score = Column(Float)
    status = Column(String)
    is_sample = Column(Boolean, default=True)
    added_at = Column(DateTime, default=datetime.datetime.utcnow)


class UserFeedback(Base):
    __tablename__ = "user_feedback"

    id = Column(Integer, primary_key=True, index=True)
    url = Column(String)
    predicted_status = Column(String)
    reported_status = Column(String)  # "False Positive", "False Negative", "Confirmed Correct"
    user_notes = Column(Text, nullable=True)
    submitted_at = Column(DateTime, default=datetime.datetime.utcnow)


def init_db():
    Base.metadata.create_all(bind=engine)

    # Ensure backward-compatible migration if an existing SQLite DB lacks is_sample
    inspector = inspect(engine)
    if "threat_domains" in inspector.get_table_names():
        columns = {col["name"] for col in inspector.get_columns("threat_domains")}
        if "is_sample" not in columns:
            with engine.begin() as conn:
                conn.execute(text("ALTER TABLE threat_domains ADD COLUMN is_sample BOOLEAN DEFAULT 1"))

    db = SessionLocal()
    try:
        # Seed clearly labeled sample threat intelligence if table is empty
        # Note: scan_records intentionally starts empty so Dashboard & History reflect real user scans only.
        if db.query(ThreatDomain).count() == 0:
            sample_threats = [
                ThreatDomain(
                    domain="longphishingsite.tk",
                    threat_category="Sample: Credential Harvesting",
                    risk_score=94.5,
                    status="Sample Threat",
                    is_sample=True,
                ),
                ThreatDomain(
                    domain="secure-login-site.net",
                    threat_category="Sample: Financial Phishing",
                    risk_score=88.0,
                    status="Sample Threat",
                    is_sample=True,
                ),
                ThreatDomain(
                    domain="paypal-security-update.xyz",
                    threat_category="Sample: Financial Phishing",
                    risk_score=96.2,
                    status="Sample Threat",
                    is_sample=True,
                ),
                ThreatDomain(
                    domain="bank-update.top",
                    threat_category="Sample: Credential Harvesting",
                    risk_score=91.0,
                    status="Sample Threat",
                    is_sample=True,
                ),
                ThreatDomain(
                    domain="google.com",
                    threat_category="Sample: Verified Domain",
                    risk_score=0.0,
                    status="Sample Whitelisted",
                    is_sample=True,
                ),
            ]
            db.bulk_save_objects(sample_threats)
            db.commit()
    finally:
        db.close()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

import json
import datetime
from sqlalchemy import create_engine, Column, Integer, String, Float, Boolean, Text, DateTime
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

DB_URL = "sqlite:///./phishing_platform.db"

engine = create_engine(DB_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

class ScanRecord(Base):
    __tablename__ = "scan_records"

    id = Column(Integer, primary_key=True, index=True)
    url = Column(String, index=True)
    status = Column(String) # "Legitimate" or "Phishing"
    risk_level = Column(String) # "Low", "Medium", "High", "Critical"
    confidence_score = Column(Float)
    phishing_probability = Column(Float)
    features_json = Column(Text)
    warnings_json = Column(Text)
    scanned_at = Column(DateTime, default=datetime.datetime.utcnow)

class ThreatDomain(Base):
    __tablename__ = "threat_domains"

    id = Column(Integer, primary_key=True, index=True)
    domain = Column(String, unique=True, index=True)
    threat_category = Column(String) # "Credential Harvesting", "Financial Phishing", "Malware Delivery"
    risk_score = Column(Float)
    status = Column(String) # "Active Threat", "Whitelisted"
    added_at = Column(DateTime, default=datetime.datetime.utcnow)

class UserFeedback(Base):
    __tablename__ = "user_feedback"

    id = Column(Integer, primary_key=True, index=True)
    url = Column(String)
    predicted_status = Column(String)
    reported_status = Column(String) # "False Positive", "False Negative", "Confirmed Correct"
    user_notes = Column(Text, nullable=True)
    submitted_at = Column(DateTime, default=datetime.datetime.utcnow)

def init_db():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    # Seed initial threat intelligence database if empty
    if db.query(ThreatDomain).count() == 0:
        initial_threats = [
            ThreatDomain(domain="longphishingsite.tk", threat_category="Credential Harvesting", risk_score=94.5, status="Active Threat"),
            ThreatDomain(domain="secure-login-site.net", threat_category="Financial Phishing", risk_score=88.0, status="Active Threat"),
            ThreatDomain(domain="paypal-security-update.xyz", threat_category="Financial Phishing", risk_score=96.2, status="Active Threat"),
            ThreatDomain(domain="bank-update.top", threat_category="Credential Harvesting", risk_score=91.0, status="Active Threat"),
            ThreatDomain(domain="apple-id-verify.click", threat_category="Identity Theft", risk_score=89.4, status="Active Threat"),
            ThreatDomain(domain="google.com", threat_category="Verified Domain", risk_score=0.0, status="Whitelisted"),
            ThreatDomain(domain="microsoft.com", threat_category="Verified Domain", risk_score=0.0, status="Whitelisted"),
            ThreatDomain(domain="amazon.com", threat_category="Verified Domain", risk_score=0.0, status="Whitelisted"),
        ]
        db.bulk_save_objects(initial_threats)
        db.commit()

    # Seed initial scan records if empty
    if db.query(ScanRecord).count() == 0:
        initial_scans = [
            ScanRecord(
                url="https://www.longphishingsite.tk/login-verify-account-123",
                status="Phishing",
                risk_level="Critical",
                confidence_score=92.5,
                phishing_probability=0.925,
                features_json=json.dumps({"url_length": 58, "has_at_symbol": 0, "num_subdomains": 2, "has_prefix_suffix": 1}),
                warnings_json=json.dumps(["High-risk TLD", "Hyphens in domain", "Path contains action keywords"]),
                scanned_at=datetime.datetime.utcnow() - datetime.timedelta(minutes=120)
            ),
            ScanRecord(
                url="https://www.google.com",
                status="Legitimate",
                risk_level="Low",
                confidence_score=96.0,
                phishing_probability=0.040,
                features_json=json.dumps({"url_length": 22, "has_at_symbol": 0, "num_subdomains": 0, "has_prefix_suffix": 0}),
                warnings_json=json.dumps([]),
                scanned_at=datetime.datetime.utcnow() - datetime.timedelta(minutes=95)
            ),
            ScanRecord(
                url="http://192.168.1.1/@secure-paypal.xyz",
                status="Phishing",
                risk_level="Critical",
                confidence_score=97.8,
                phishing_probability=0.978,
                features_json=json.dumps({"url_length": 38, "has_at_symbol": 1, "has_ip_address": 1}),
                warnings_json=json.dumps(["Contains @ symbol", "Uses raw IP address", "No HTTPS", "High risk TLD"]),
                scanned_at=datetime.datetime.utcnow() - datetime.timedelta(minutes=45)
            ),
            ScanRecord(
                url="https://github.com/facebook/react",
                status="Legitimate",
                risk_level="Low",
                confidence_score=94.2,
                phishing_probability=0.058,
                features_json=json.dumps({"url_length": 33, "has_at_symbol": 0, "num_subdomains": 0}),
                warnings_json=json.dumps([]),
                scanned_at=datetime.datetime.utcnow() - datetime.timedelta(minutes=15)
            ),
        ]
        db.bulk_save_objects(initial_scans)
        db.commit()

    db.close()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

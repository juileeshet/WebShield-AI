import json
import time
from collections import defaultdict, deque
from contextlib import asynccontextmanager
from typing import List, Literal, Optional

from fastapi import Depends, FastAPI, Header, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator
from sqlalchemy.orm import Session

from config import (
    ADMIN_API_KEY,
    CORS_ALLOW_CREDENTIALS,
    CORS_ORIGINS,
    RATE_LIMIT_REQUESTS,
    RATE_LIMIT_WINDOW_SECONDS,
)
from database import ScanRecord, ThreatDomain, UserFeedback, get_db, init_db
from ml_model import model_instance


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="WebShield AI Engine",
    description="Intelligent ML-Based Phishing Website Detection System",
    version="2.1.0",
    lifespan=lifespan,
)

# Enable CORS for trusted origins
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=CORS_ALLOW_CREDENTIALS,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Lightweight in-memory sliding-window rate limiter per client IP
_rate_limit_buckets: dict[str, deque] = defaultdict(deque)


def rate_limit(request: Request):
    if RATE_LIMIT_REQUESTS <= 0:
        return
    client_ip = request.client.host if request.client else "unknown"
    now = time.monotonic()
    bucket = _rate_limit_buckets[client_ip]
    cutoff = now - RATE_LIMIT_WINDOW_SECONDS
    while bucket and bucket[0] < cutoff:
        bucket.popleft()
    if len(bucket) >= RATE_LIMIT_REQUESTS:
        raise HTTPException(
            status_code=429,
            detail="Rate limit exceeded. Please wait before sending more requests.",
        )
    bucket.append(now)


def require_admin_key(x_api_key: Optional[str] = Header(default=None)):
    """Enforces X-API-Key header on destructive endpoints when ADMIN_API_KEY is set."""
    if ADMIN_API_KEY and x_api_key != ADMIN_API_KEY:
        raise HTTPException(status_code=401, detail="Invalid or missing X-API-Key")


# Pydantic Schemas
class URLScanRequest(BaseModel):
    url: str = Field(..., min_length=1, max_length=2048)

    @field_validator("url")
    @classmethod
    def validate_non_blank(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("URL cannot be empty")
        return cleaned


class BatchScanRequest(BaseModel):
    urls: List[str] = Field(..., min_length=1, max_length=20)


class SimulationRequest(BaseModel):
    url_length_flag: int = Field(0, ge=0, le=1)
    has_at_symbol: int = Field(0, ge=0, le=1)
    num_subdomains: int = Field(0, ge=0, le=10)
    has_prefix_suffix: int = Field(0, ge=0, le=1)
    has_ip_address: int = Field(0, ge=0, le=1)
    no_https: int = Field(0, ge=0, le=1)
    has_suspicious_keyword: int = Field(0, ge=0, le=1)
    depth_flag: int = Field(0, ge=0, le=1)
    has_double_slash: int = Field(0, ge=0, le=1)
    tld_risk: int = Field(0, ge=0, le=1)


class FeedbackRequest(BaseModel):
    url: str = Field(..., min_length=1, max_length=2048)
    predicted_status: Literal["Phishing", "Legitimate"]
    reported_status: Literal["False Positive", "False Negative", "Confirmed Correct"]
    user_notes: Optional[str] = Field(default=None, max_length=500)

    @field_validator("url")
    @classmethod
    def validate_url_not_blank(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("URL cannot be empty")
        return cleaned


def _save_scan_record(db: Session, prediction: dict) -> ScanRecord:
    record = ScanRecord(
        url=prediction["url"],
        status=prediction["status"],
        risk_level=prediction["risk_level"],
        confidence_score=prediction["confidence_score"],
        phishing_probability=prediction["phishing_probability"],
        features_json=json.dumps(prediction["features"]),
        warnings_json=json.dumps(prediction["warnings"]),
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


@app.get("/")
def read_root():
    return {
        "status": "online",
        "system": "WebShield AI Engine",
        "version": "2.1.0",
        "model": "Logistic Regression + Random Forest Ensemble",
    }


@app.post("/api/scan", dependencies=[Depends(rate_limit)])
def scan_url(request: URLScanRequest, db: Session = Depends(get_db)):
    prediction = model_instance.predict_url(request.url)
    record = _save_scan_record(db, prediction)
    prediction["id"] = record.id
    prediction["scanned_at"] = record.scanned_at.isoformat()
    return prediction


@app.post("/api/batch-scan", dependencies=[Depends(rate_limit)])
def batch_scan_urls(request: BatchScanRequest, db: Session = Depends(get_db)):
    cleaned_urls = [u.strip() for u in request.urls[:20] if u and u.strip()]
    if not cleaned_urls:
        raise HTTPException(status_code=400, detail="URL list cannot be empty")

    results = []
    for url in cleaned_urls:
        if len(url) > 2048:
            raise HTTPException(status_code=422, detail="URL exceeds maximum length of 2048 characters")
        pred = model_instance.predict_url(url)
        record = _save_scan_record(db, pred)
        pred["id"] = record.id
        pred["scanned_at"] = record.scanned_at.isoformat()
        results.append(pred)

    return {"total": len(results), "results": results}


@app.post("/api/simulate", dependencies=[Depends(rate_limit)])
def simulate_features(request: SimulationRequest):
    """Evaluates a user-modified 10-feature vector through the real trained ML ensemble."""
    vector = [
        request.url_length_flag,
        request.has_at_symbol,
        request.num_subdomains,
        request.has_prefix_suffix,
        request.has_ip_address,
        request.no_https,
        request.has_suspicious_keyword,
        request.depth_flag,
        request.has_double_slash,
        request.tld_risk,
    ]
    return model_instance.predict_features(vector)


@app.get("/api/scans")
def get_scans(
    query: Optional[str] = Query(default=None, max_length=256),
    status: Optional[str] = Query(default=None, max_length=32),
    limit: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(get_db),
):
    q = db.query(ScanRecord)
    if status and status.lower() != "all":
        q = q.filter(ScanRecord.status.ilike(f"%{status}%"))
    if query:
        q = q.filter(ScanRecord.url.contains(query))

    records = q.order_by(ScanRecord.scanned_at.desc()).limit(limit).all()

    formatted = []
    for r in records:
        try:
            feats = json.loads(r.features_json)
        except Exception:
            feats = {}
        try:
            warns = json.loads(r.warnings_json)
        except Exception:
            warns = []

        formatted.append({
            "id": r.id,
            "url": r.url,
            "status": r.status,
            "risk_level": r.risk_level,
            "confidence_score": r.confidence_score,
            "phishing_probability": r.phishing_probability,
            "features": feats,
            "warnings": warns,
            "scanned_at": r.scanned_at.isoformat() if r.scanned_at else "",
        })

    return {"count": len(formatted), "scans": formatted}


@app.delete("/api/scans/{scan_id}", dependencies=[Depends(rate_limit), Depends(require_admin_key)])
def delete_scan(scan_id: int, db: Session = Depends(get_db)):
    record = db.query(ScanRecord).filter(ScanRecord.id == scan_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Scan record not found")
    db.delete(record)
    db.commit()
    return {"message": "Record deleted successfully", "id": scan_id}


def get_model_metrics_payload(db: Session) -> dict:
    """
    Returns genuine offline held-out evaluation metrics without mutating them with live feedback.
    User-submitted feedback counts are returned separately in feedback_summary.
    """
    metrics = model_instance.metrics.copy()

    fp_reports = db.query(UserFeedback).filter(UserFeedback.reported_status == "False Positive").count()
    fn_reports = db.query(UserFeedback).filter(UserFeedback.reported_status == "False Negative").count()
    confirmed_reports = db.query(UserFeedback).filter(UserFeedback.reported_status == "Confirmed Correct").count()
    total_feedback = db.query(UserFeedback).count()

    metrics["feedback_summary"] = {
        "total_feedback": total_feedback,
        "false_positive_reports": fp_reports,
        "false_negative_reports": fn_reports,
        "confirmed_reports": confirmed_reports,
    }
    return metrics


@app.get("/api/dashboard/stats")
def get_dashboard_stats(db: Session = Depends(get_db)):
    total_scans = db.query(ScanRecord).count()
    phishing_count = db.query(ScanRecord).filter(ScanRecord.status == "Phishing").count()
    legitimate_count = db.query(ScanRecord).filter(ScanRecord.status == "Legitimate").count()

    phishing_rate = round((phishing_count / total_scans * 100), 1) if total_scans > 0 else 0.0

    critical_count = db.query(ScanRecord).filter(ScanRecord.risk_level == "Critical").count()
    high_count = db.query(ScanRecord).filter(ScanRecord.risk_level == "High").count()
    medium_count = db.query(ScanRecord).filter(ScanRecord.risk_level == "Medium").count()
    low_count = db.query(ScanRecord).filter(ScanRecord.risk_level == "Low").count()

    recent_threats = (
        db.query(ScanRecord)
        .filter(ScanRecord.status == "Phishing")
        .order_by(ScanRecord.scanned_at.desc())
        .limit(5)
        .all()
    )
    recent_threat_list = [{
        "id": r.id,
        "url": r.url,
        "risk_level": r.risk_level,
        "confidence": r.confidence_score,
        "scanned_at": r.scanned_at.isoformat() if r.scanned_at else "",
    } for r in recent_threats]

    return {
        "total_scans": total_scans,
        "phishing_count": phishing_count,
        "legitimate_count": legitimate_count,
        "phishing_rate": phishing_rate,
        "risk_distribution": {
            "Critical": critical_count,
            "High": high_count,
            "Medium": medium_count,
            "Low": low_count,
        },
        "recent_threats": recent_threat_list,
        "model_accuracy": model_instance.metrics["accuracy"],
    }


@app.get("/api/model/metrics")
def get_model_metrics(db: Session = Depends(get_db)):
    return get_model_metrics_payload(db)


@app.get("/api/threats")
def get_threat_feed(db: Session = Depends(get_db)):
    threats = db.query(ThreatDomain).order_by(ThreatDomain.risk_score.desc()).all()
    return [{
        "id": t.id,
        "domain": t.domain,
        "threat_category": t.threat_category,
        "risk_score": t.risk_score,
        "status": t.status,
        "is_sample": bool(t.is_sample),
        "added_at": t.added_at.isoformat() if t.added_at else "",
    } for t in threats]


@app.post("/api/feedback", dependencies=[Depends(rate_limit)])
def submit_feedback(request: FeedbackRequest, db: Session = Depends(get_db)):
    fb = UserFeedback(
        url=request.url,
        predicted_status=request.predicted_status,
        reported_status=request.reported_status,
        user_notes=request.user_notes,
    )
    db.add(fb)
    db.commit()
    return {"message": "Feedback logged for future dataset review"}

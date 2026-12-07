import os

BACKEND_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.dirname(BACKEND_DIR)

try:
    from dotenv import load_dotenv

    load_dotenv(os.path.join(PROJECT_ROOT, ".env"))
    load_dotenv(os.path.join(BACKEND_DIR, ".env"))
except ImportError:
    # Minimal fallback if python-dotenv is not installed yet
    for env_path in (os.path.join(PROJECT_ROOT, ".env"), os.path.join(BACKEND_DIR, ".env")):
        if os.path.exists(env_path):
            with open(env_path, "r", encoding="utf-8") as f:
                for raw_line in f:
                    line = raw_line.strip()
                    if not line or line.startswith("#") or "=" not in line:
                        continue
                    key, val = line.split("=", 1)
                    os.environ.setdefault(key.strip(), val.strip().strip('"').strip("'"))

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./phishing_platform.db")


def _resolve_backend_path(raw_path: str) -> str:
    if os.path.isabs(raw_path):
        return raw_path
    backend_candidate = os.path.join(BACKEND_DIR, raw_path)
    root_candidate = os.path.join(PROJECT_ROOT, raw_path)
    if os.path.exists(backend_candidate) or not os.path.exists(root_candidate):
        return backend_candidate
    return root_candidate


DATASET_PATH = _resolve_backend_path(
    os.getenv("DATASET_PATH", os.path.join("data", "phiusiil_urls_10k.csv"))
)
MODEL_ARTIFACT_PATH = _resolve_backend_path(
    os.getenv("MODEL_ARTIFACT_PATH", os.path.join("artifacts", "phishing_ensemble.joblib"))
)
CLASSIFICATION_THRESHOLD = float(os.getenv("CLASSIFICATION_THRESHOLD", "0.45"))

_raw_cors = os.getenv("CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000")
CORS_ORIGINS = [origin.strip() for origin in _raw_cors.split(",") if origin.strip()] or [
    "http://localhost:3000"
]
CORS_ALLOW_CREDENTIALS = "*" not in CORS_ORIGINS

ADMIN_API_KEY = os.getenv("ADMIN_API_KEY", "").strip()
RATE_LIMIT_REQUESTS = int(os.getenv("RATE_LIMIT_REQUESTS", "60"))
RATE_LIMIT_WINDOW_SECONDS = int(os.getenv("RATE_LIMIT_WINDOW_SECONDS", "60"))

BACKEND_HOST = os.getenv("BACKEND_HOST", "127.0.0.1")
BACKEND_PORT = int(os.getenv("BACKEND_PORT", "8000"))

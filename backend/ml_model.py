import hashlib
import os
from urllib.parse import urlparse

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
)
from sklearn.model_selection import GroupShuffleSplit, train_test_split

from config import CLASSIFICATION_THRESHOLD, DATASET_PATH, MODEL_ARTIFACT_PATH
from feature_extractor import FEATURE_NAMES, extract_features

ARTIFACT_VERSION = 2


def _extract_root_domain(url_str: str) -> str:
    """Extracts approximate registered domain (e.g., example.com) for domain-level splitting."""
    url = str(url_str or "").strip()
    if not url.startswith(("http://", "https://")):
        url = "http://" + url
    try:
        hostname = (urlparse(url).hostname or "").lower()
    except Exception:
        return url.lower()
    parts = [p for p in hostname.split(".") if p]
    if len(parts) >= 2:
        return ".".join(parts[-2:])
    return hostname or url.lower()


def _compute_metrics(y_true: np.ndarray, probs: np.ndarray, threshold: float) -> dict:
    """Computes classification metrics and 2x2 confusion matrix at a given probability threshold."""
    y_pred = (probs >= threshold).astype(int)
    return {
        "accuracy": round(float(accuracy_score(y_true, y_pred) * 100), 2),
        "precision": round(float(precision_score(y_true, y_pred, zero_division=0) * 100), 2),
        "recall": round(float(recall_score(y_true, y_pred, zero_division=0) * 100), 2),
        "f1_score": round(float(f1_score(y_true, y_pred, zero_division=0) * 100), 2),
        "confusion_matrix": confusion_matrix(y_true, y_pred).tolist(),
    }


def _dataset_fingerprint(path: str, threshold: float) -> str:
    """Creates a stable cache key from dataset size, mtime, threshold, and feature schema."""
    stat = os.stat(path)
    raw = f"{ARTIFACT_VERSION}|{stat.st_size}|{int(stat.st_mtime)}|{threshold}|{','.join(FEATURE_NAMES)}"
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()[:16]


class PhishingDetectionModel:
    def __init__(self):
        self.threshold = CLASSIFICATION_THRESHOLD
        self.model = LogisticRegression(solver="liblinear", random_state=42)
        self.rf_model = RandomForestClassifier(n_estimators=50, random_state=42)
        self.is_trained = False
        self.metrics = {}
        self.load_or_train()

    def load_dataset(self):
        """
        Loads the real-world PhiUSIIL phishing URL CSV (10,000 balanced URLs:
        5,000 Legitimate = 0, 5,000 Phishing = 1), extracts 10 lexical features,
        and returns (X, y, domain_groups).
        """
        if not os.path.exists(DATASET_PATH):
            raise FileNotFoundError(f"Phishing dataset CSV not found at {DATASET_PATH}")

        df = pd.read_csv(DATASET_PATH)
        df = df.dropna(subset=["url", "label"]).copy()
        df["url"] = df["url"].astype(str).str.strip()
        df = df[df["url"] != ""]

        X = np.array([extract_features(url)["vector"] for url in df["url"]], dtype=float)
        y = df["label"].astype(int).values
        groups = np.array([_extract_root_domain(url) for url in df["url"]])
        return X, y, groups

    def load_or_train(self):
        """Loads persisted model artifacts when current, otherwise trains and saves them."""
        if os.path.exists(DATASET_PATH) and os.path.exists(MODEL_ARTIFACT_PATH):
            expected_fp = _dataset_fingerprint(DATASET_PATH, self.threshold)
            try:
                bundle = joblib.load(MODEL_ARTIFACT_PATH)
                if bundle.get("fingerprint") == expected_fp:
                    self.model = bundle["lr_model"]
                    self.rf_model = bundle["rf_model"]
                    self.metrics = bundle["metrics"]
                    self.threshold = float(bundle.get("threshold", self.threshold))
                    self.is_trained = True
                    return
            except Exception:
                pass
        self.train_model(save_artifact=True)

    def _ensemble_probs(self, lr_clf, rf_clf, X_arr: np.ndarray) -> np.ndarray:
        return 0.5 * lr_clf.predict_proba(X_arr)[:, 1] + 0.5 * rf_clf.predict_proba(X_arr)[:, 1]

    def train_model(self, save_artifact: bool = True):
        X, y, groups = self.load_dataset()

        # 1. Stratified URL-level 80/20 split
        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=0.2, random_state=42, stratify=y
        )

        self.model = LogisticRegression(solver="liblinear", random_state=42)
        self.rf_model = RandomForestClassifier(n_estimators=50, random_state=42)
        self.model.fit(X_train, y_train)
        self.rf_model.fit(X_train, y_train)
        self.is_trained = True

        url_probs = self._ensemble_probs(self.model, self.rf_model, X_test)
        url_eval = _compute_metrics(y_test, url_probs, self.threshold)

        # 2. Domain-level 80/20 split to verify generalization across unseen domains
        gss = GroupShuffleSplit(n_splits=1, test_size=0.2, random_state=42)
        dom_train_idx, dom_test_idx = next(gss.split(X, y, groups))
        dom_lr = LogisticRegression(solver="liblinear", random_state=42).fit(
            X[dom_train_idx], y[dom_train_idx]
        )
        dom_rf = RandomForestClassifier(n_estimators=50, random_state=42).fit(
            X[dom_train_idx], y[dom_train_idx]
        )
        dom_probs = self._ensemble_probs(dom_lr, dom_rf, X[dom_test_idx])
        dom_eval = _compute_metrics(y[dom_test_idx], dom_probs, self.threshold)
        dom_eval["test_samples"] = int(len(dom_test_idx))
        dom_eval["unique_test_domains"] = int(len(set(groups[dom_test_idx])))

        # Logistic Regression coefficients & Random Forest feature importances
        coefs = self.model.coef_[0].tolist()
        rf_importances = self.rf_model.feature_importances_.tolist()

        feature_weights = []
        for name, coef, rf_imp in zip(FEATURE_NAMES, coefs, rf_importances):
            feature_weights.append({
                "feature": name,
                "weight": round(float(coef), 4),
                "importance": round(float(rf_imp), 4),
            })

        feature_weights.sort(key=lambda x: abs(x["weight"]), reverse=True)

        self.metrics = {
            **url_eval,
            "threshold": self.threshold,
            "total_samples": int(len(y)),
            "train_samples": int(len(y_train)),
            "test_samples": int(len(y_test)),
            "unique_domains": int(len(set(groups))),
            "dataset_name": "PhiUSIIL Phishing URL Dataset (UCI ML Repository)",
            "domain_split_metrics": dom_eval,
            "feature_weights": feature_weights,
        }

        if save_artifact:
            os.makedirs(os.path.dirname(MODEL_ARTIFACT_PATH), exist_ok=True)
            joblib.dump(
                {
                    "fingerprint": _dataset_fingerprint(DATASET_PATH, self.threshold),
                    "threshold": self.threshold,
                    "lr_model": self.model,
                    "rf_model": self.rf_model,
                    "metrics": self.metrics,
                },
                MODEL_ARTIFACT_PATH,
            )

    def _predict_vector(self, vector_values: list) -> dict:
        """Runs the trained LR + RF ensemble on a 10-element feature vector."""
        vector = np.array([vector_values], dtype=float)
        lr_prob = float(self.model.predict_proba(vector)[0][1])
        rf_prob = float(self.rf_model.predict_proba(vector)[0][1])
        combined_prob = round((lr_prob * 0.5) + (rf_prob * 0.5), 4)

        is_phishing = combined_prob >= self.threshold
        status = "Phishing" if is_phishing else "Legitimate"
        # Predicted-class probability (not raw phishing probability when Legitimate)
        confidence_score = round(max(combined_prob, 1.0 - combined_prob) * 100, 2)

        if combined_prob >= 0.80:
            risk_level = "Critical"
        elif combined_prob >= self.threshold:
            risk_level = "High"
        elif combined_prob >= 0.25:
            risk_level = "Medium"
        else:
            risk_level = "Low"

        return {
            "is_phishing": is_phishing,
            "status": status,
            "confidence_score": confidence_score,
            "risk_level": risk_level,
            "phishing_probability": combined_prob,
            "lr_probability": round(lr_prob, 4),
            "rf_probability": round(rf_prob, 4),
            "threshold": self.threshold,
        }

    def predict_features(self, feature_vector: list) -> dict:
        """Evaluates a custom 10-feature vector directly through the trained ensemble."""
        return self._predict_vector(feature_vector)

    def predict_url(self, url_str: str) -> dict:
        extracted = extract_features(url_str)
        pred = self._predict_vector(extracted["vector"])

        warnings = []
        if extracted["has_at_symbol"]:
            warnings.append("URL contains '@' symbol, often used to bypass domain checks.")
        if extracted["has_ip_address"]:
            warnings.append("URL uses a raw IP address instead of a domain name.")
        if extracted["no_https"]:
            warnings.append("Connection lacks HTTPS security encryption.")
        if extracted["has_suspicious_keyword"]:
            warnings.append("URL path contains sensitive action keywords (login/verify/bank/credential).")
        if extracted["has_prefix_suffix"]:
            warnings.append("Domain name contains hyphens commonly used in spoofing.")
        if extracted["subdomain_flag"]:
            warnings.append(
                f"URL uses {extracted['num_subdomains']} subdomain level(s) beyond the root domain."
            )
        if extracted["tld_risk"]:
            warnings.append("URL uses a high-risk Top Level Domain (TLD).")
        if extracted["url_length_flag"]:
            warnings.append("URL is abnormally long (>= 54 characters).")
        if extracted["depth_flag"]:
            warnings.append(f"URL has deep path nesting ({extracted['url_depth']} path segments).")
        if extracted["has_double_slash"]:
            warnings.append("URL contains double slash redirect sequence.")

        return {
            "url": url_str,
            **pred,
            "warnings": warnings,
            "features": extracted,
        }


# Global Singleton Instance
model_instance = PhishingDetectionModel()


if __name__ == "__main__":
    model_instance.train_model(save_artifact=True)
    print("Trained and saved model artifact:", MODEL_ARTIFACT_PATH)
    print("URL-split metrics:", model_instance.metrics["accuracy"], model_instance.metrics["confusion_matrix"])
    print("Domain-split metrics:", model_instance.metrics["domain_split_metrics"])

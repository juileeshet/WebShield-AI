import os
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, confusion_matrix
from feature_extractor import extract_features, FEATURE_NAMES

DATASET_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", "phiusiil_urls_10k.csv")

class PhishingDetectionModel:
    def __init__(self):
        self.model = LogisticRegression(solver='liblinear', random_state=42)
        self.rf_model = RandomForestClassifier(n_estimators=50, random_state=42)
        self.is_trained = False
        self.metrics = {}
        self.train_model()

    def load_dataset(self):
        """
        Loads the real-world PhiUSIIL phishing URL CSV (10,000 balanced URLs:
        5,000 Legitimate = 0, 5,000 Phishing = 1) and runs extract_features()
        over every URL to build the feature matrix X and label vector y.
        """
        if not os.path.exists(DATASET_PATH):
            raise FileNotFoundError(f"Phishing dataset CSV not found at {DATASET_PATH}")

        df = pd.read_csv(DATASET_PATH)
        df = df.dropna(subset=['url', 'label']).copy()
        df['url'] = df['url'].astype(str).str.strip()
        df = df[df['url'] != '']

        X = np.array([extract_features(url)['vector'] for url in df['url']], dtype=float)
        y = df['label'].astype(int).values
        return X, y

    def train_model(self):
        X, y = self.load_dataset()

        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=0.2, random_state=42, stratify=y
        )

        self.model.fit(X_train, y_train)
        self.rf_model.fit(X_train, y_train)
        self.is_trained = True

        # Evaluate ensemble predictions on held-out 20% test split
        lr_probs = self.model.predict_proba(X_test)[:, 1]
        rf_probs = self.rf_model.predict_proba(X_test)[:, 1]
        y_pred = ((lr_probs * 0.5 + rf_probs * 0.5) >= 0.5).astype(int)

        acc = round(float(accuracy_score(y_test, y_pred) * 100), 2)
        prec = round(float(precision_score(y_test, y_pred, zero_division=0) * 100), 2)
        rec = round(float(recall_score(y_test, y_pred, zero_division=0) * 100), 2)
        f1 = round(float(f1_score(y_test, y_pred, zero_division=0) * 100), 2)
        cm = confusion_matrix(y_test, y_pred).tolist()

        # Logistic Regression coefficients as feature importance
        coefs = self.model.coef_[0].tolist()
        rf_importances = self.rf_model.feature_importances_.tolist()

        feature_weights = []
        for name, coef, rf_imp in zip(FEATURE_NAMES, coefs, rf_importances):
            feature_weights.append({
                'feature': name,
                'weight': round(float(coef), 4),
                'importance': round(float(rf_imp), 4)
            })

        feature_weights.sort(key=lambda x: abs(x['weight']), reverse=True)

        self.metrics = {
            'accuracy': acc,
            'precision': prec,
            'recall': rec,
            'f1_score': f1,
            'confusion_matrix': cm,
            'total_samples': int(len(y)),
            'train_samples': int(len(y_train)),
            'test_samples': int(len(y_test)),
            'dataset_name': 'PhiUSIIL Phishing URL Dataset (UCI ML Repository)',
            'feature_weights': feature_weights
        }

    def predict_url(self, url_str: str) -> dict:
        extracted = extract_features(url_str)
        vector = np.array([extracted['vector']])

        # Model Prediction
        lr_prob = float(self.model.predict_proba(vector)[0][1]) # Phishing probability

        rf_prob = float(self.rf_model.predict_proba(vector)[0][1])
        combined_prob = round((lr_prob * 0.5) + (rf_prob * 0.5), 4)

        is_phishing = combined_prob >= 0.5
        status = "Phishing" if is_phishing else "Legitimate"

        # Risk level determination
        if combined_prob >= 0.8:
            risk_level = "Critical"
        elif combined_prob >= 0.5:
            risk_level = "High"
        elif combined_prob >= 0.25:
            risk_level = "Medium"
        else:
            risk_level = "Low"

        # Construct anomaly warning list based on active flags
        warnings = []
        if extracted['has_at_symbol']:
            warnings.append("URL contains '@' symbol, often used to bypass domain checks.")
        if extracted['has_ip_address']:
            warnings.append("URL uses a raw IP address instead of a domain name.")
        if extracted['no_https']:
            warnings.append("Connection lacks HTTPS security encryption.")
        if extracted['has_suspicious_keyword']:
            warnings.append("URL path contains sensitive action keywords (login/verify/bank/credential).")
        if extracted['has_prefix_suffix']:
            warnings.append("Domain name contains hyphens commonly used in spoofing.")
        if extracted['subdomain_flag']:
            warnings.append("URL utilizes multiple subdomains to obscure actual host.")
        if extracted['tld_risk']:
            warnings.append("URL uses a high-risk Top Level Domain (TLD).")
        if extracted['url_length_flag']:
            warnings.append("URL is abnormally long (>54 characters).")
        if extracted['has_double_slash']:
            warnings.append("URL contains double slash redirect sequence.")

        return {
            'url': url_str,
            'is_phishing': is_phishing,
            'status': status,
            'confidence_score': round(combined_prob * 100, 2),
            'risk_level': risk_level,
            'phishing_probability': combined_prob,
            'warnings': warnings,
            'features': extracted
        }

# Global Singleton Instance
model_instance = PhishingDetectionModel()

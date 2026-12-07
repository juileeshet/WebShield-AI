# WebShield AI

### Intelligent ML-Based Phishing Website Detection System

**WebShield AI** is an intelligent machine-learning-based phishing website detection system designed to analyze URLs, identify potential phishing threats, and provide real-time risk assessment. The system combines machine learning models with an interactive web interface for URL scanning, threat analysis, model evaluation, and audit logging.

## Tech Stack

### Backend

* **Python 3.14**
* **FastAPI** — REST API and backend server
* **Scikit-learn** — Machine learning implementation
* **Logistic Regression** — Classification model
* **Random Forest** — Classification model
* **SQLite** — Database for scan history and audit logs

### Frontend

* **React 18**
* **Vite**
* **Light Neutral Cream UI Theme**

## Key Features

### 1. Real-Time URL Scanner

Analyzes submitted URLs using **10 URL-based feature signals** and generates a corresponding phishing risk score to assess the potential threat level.

### 2. Interactive ML Simulator

Provides a **What-If feature simulator** backed by `POST /api/simulate` that evaluates modified 10-feature vectors through the actual trained Logistic Regression + Random Forest ensemble in real time.

### 3. Threat Dashboard

Provides an overview of system activity through:

* System statistics
* Risk distribution
* Bulk URL analysis
* Threat assessment insights

### 4. Scan Audit Logs

Maintains a searchable history of previously analyzed URLs. Users can review scan records and export audit data in **CSV format** for further analysis.

### 5. Model Diagnostics

Provides offline evaluation metrics computed via stratified 80/20 `train_test_split` (plus a `GroupShuffleSplit` domain-level generalization check) over 10,000 real URLs from the **PhiUSIIL Phishing URL Dataset (UCI ML Repository)**:

* Accuracy: **93.0%** (stratified held-out 2,000-URL test split at threshold `0.45`)
* Precision: **97.15%** | Recall: **88.6%** | F1-Score: **92.68%**
* Confusion Matrix (`[[974, 26], [114, 886]]`)
* Domain-Level Split Metrics & Separate User Feedback Log Summary

## Running the Application

### Manual Setup

#### 1. Start the Backend Server

Open a terminal and run:

```cmd
cd WebShield-AI-main
cd backend
python -m uvicorn main:app --reload --port 8000
```

The FastAPI backend will start on port **8000**.

#### 2. Start the Frontend

Open another terminal and run:

```cmd
cd WebShield-AI-main
cd frontend
npm run dev
```

The React frontend will start using Vite.

### Access the Application

Open the following URL in your browser:

**http://localhost:3000**

## System Architecture

The application follows a frontend–backend architecture:

**React + Vite Frontend → FastAPI Backend → ML Models → SQLite Database**

The frontend communicates with the FastAPI backend through API requests. The backend processes URL features, performs phishing classification using the trained machine-learning models, stores scan information in SQLite, and returns the analysis results to the frontend.

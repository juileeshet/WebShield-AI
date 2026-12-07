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

### 2. Interactive Simulator

Provides a **What-If feature simulator** that allows users to modify individual URL characteristics and observe how changes affect the model's predicted probability in real time.

### 3. Threat Dashboard

Provides an overview of system activity through:

* System statistics
* Risk distribution
* Bulk URL analysis
* Threat assessment insights

### 4. Scan Audit Logs

Maintains a searchable history of previously analyzed URLs. Users can review scan records and export audit data in **CSV format** for further analysis.

### 5. Model Diagnostics

Provides real model performance and evaluation metrics computed via an 80/20 `train_test_split` over 10,000 real URLs from the **PhiUSIIL Phishing URL Dataset (UCI ML Repository)**, including:

* Accuracy: **92.25%** (stratified held-out 2,000-URL test split)
* Precision
* Recall
* Confusion Matrix (`accuracy_score` & `confusion_matrix`)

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

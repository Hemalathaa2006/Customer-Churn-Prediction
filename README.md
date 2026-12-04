# Customer Churn Prediction

![Python](https://img.shields.io/badge/Python-3.12-blue?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-Backend-009688?logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![Scikit-Learn](https://img.shields.io/badge/Scikit--Learn-ML%20Pipeline-F7931E?logo=scikitlearn&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-CSS-38B2AC?logo=tailwind-css&logoColor=white)

> **"Identify customers at risk before they leave."**

## About

**Customer Churn Prediction** is a beginner-friendly, full-stack AI analytics web application that helps businesses predict which customers are likely to cancel their subscription, understand **why** they are at risk using **SHAP explainability**, and take targeted retention actions.

It starts immediately in **Demo Mode** with a realistic 7,043-customer telecommunications dataset—no manual setup or database server required—while allowing analysts to upload their own CSV datasets at any time.

---

## Features

- **Secure Control Center Login & Profile Management**: Industrial AI login portal with protected dashboard routes, interactive header profile menu, editable administrator profile (`Name`, `Email`, `Last Login`), and working logout.
- **Executive Dashboard**: KPI cards (Total Customers, Churn Rate, High Risk, Revenue at Risk), interactive charts, and recent high-risk customer alerts.
- **Customer Data Manager**: Drag-and-drop CSV upload, missing-value and column-type quality summary, search, filtering, sorting, pagination, and a detailed Customer Profile view.
- **Single & Batch Churn Prediction**: Score an individual customer in real time or upload a multi-customer CSV to score hundreds of accounts and export results as CSV.
- **Interactive Data Explorer & Analytics**: Slice churn patterns by contract type, tenure, monthly charges, payment method, and internet service.
- **Machine Learning Comparison**: Trains and compares Logistic Regression, Decision Tree, and Random Forest models using Accuracy, Precision, Recall, F1 Score, ROC-AUC, Confusion Matrix, and ROC Curve.
- **Explainable AI (SHAP)**: Translates model predictions into plain-English risk drivers (`+` pushes toward churn, `-` protects against churn) with a "How to interpret this" guide.
- **Business Insights & Retention Playbook**: Converts ML findings into prioritized recommendations for non-technical stakeholders.
- **Reports & Exports**: View an executive summary report and download either a full scored CSV or a formatted PDF report.
- **Dark & Light Mode**: Clean SaaS UI with collapsible sidebar, mobile drawer, tooltips, skeleton loaders, and toast notifications.

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18, Vite, Tailwind CSS, React Router, Recharts, Lucide Icons |
| **Backend** | Python 3.12, FastAPI, Uvicorn, Pydantic |
| **Machine Learning** | Pandas, NumPy, Scikit-learn, SHAP, Joblib |
| **Reports** | ReportLab (PDF), CSV Streaming |
| **Testing** | Pytest, FastAPI TestClient, Vitest, React Testing Library |

---

## Project Structure

```text
customer-churn-prediction/
├── backend/
│   ├── main.py              # FastAPI routes, analytics, insights & report endpoints
│   ├── model.py             # ML training, evaluation, comparison & model persistence
│   ├── preprocessing.py     # Data cleaning, feature engineering & ColumnTransformer
│   ├── prediction.py        # Single/batch inference, SHAP explainability & recommendations
│   ├── data_loader.py       # CSV validation, quality summary & customer pagination
│   ├── requirements.txt
│   └── models/              # Saved best model pipeline (.joblib) & metrics report (.json)
├── frontend/
│   ├── src/
│   │   ├── components/      # Sidebar, Header, StatCard, ChartCard, RiskBadge, Loading, Modal
│   │   ├── pages/           # Login, Profile, Dashboard, Customers, PredictChurn, DataExplorer,
│   │   │                    # Analytics, ModelPerformance, Explainability, BusinessInsights, Reports, Settings
│   │   ├── services/        # api.js (REST client) & auth.js (demo session & profile state)
│   │   ├── data/demoData.js # Default form presets & explorer column metadata
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
├── data/
│   └── customer_churn.csv   # 7,043-row sample customer churn dataset
├── tests/
│   └── test_backend.py      # Automated backend & ML API test suite
├── .env.example
├── .gitignore
└── README.md
```

---

## Machine Learning & How It Works

1. **Preprocessing (`preprocessing.py`)**: Coerces numeric fields (such as blank `TotalCharges`), imputes missing values cleanly, scales numeric features, one-hot encodes categorical columns, and adds engineered features (`service_count`, `avg_monthly_spend`).
2. **Training & Selection (`model.py`)**: Uses an 80/20 stratified train/test split to evaluate **Logistic Regression**, **Decision Tree**, and **Random Forest**, automatically selecting the model with the highest **ROC-AUC** score.
3. **Explainability (`prediction.py`)**: Uses **SHAP** (`LinearExplainer` or `TreeExplainer`) to compute per-customer feature attributions and aggregates encoded columns back to human-readable attribute names.
4. **Retention Engine (`prediction.py`)**: Combines churn risk tier and customer attributes (e.g., month-to-month contract, high monthly charges, short tenure, missing tech support) into actionable recommendations.

---

## Authentication (Demo Mode)

All main application pages (`/dashboard`, `/customers`, `/predict`, `/explorer`, `/analytics`, `/model-performance`, `/explainability`, `/business-insights`, `/reports`, `/profile`, `/settings`) are protected routes that require signing in at `/login`.

- **Demo Administrator Email**: `administrator@churnintel.com`
- **Demo Administrator Password**: `ChurnIntel@2026`
- **Account Role**: `Business Analyst`

> **Note:** Authentication is implemented in [`frontend/src/services/auth.js`](frontend/src/services/auth.js) as a beginner-friendly demo session manager (`localStorage` when **Remember me** is checked, `sessionStorage` otherwise). It is cleanly separated so a real backend JWT/OAuth endpoint can replace it later.

---

## Dataset

The bundled demo dataset ([data/customer_churn.csv](data/customer_churn.csv)) contains **7,043 customer records** across 21 columns, including demographics, subscribed services, contract type, billing details, and historical `Churn` labels (`Yes`/`No`), with 13 realistic blank `TotalCharges` entries for 0-tenure customers to demonstrate automated data-quality handling.

---

## Model Performance

Measured on the held-out 20% test split (1,409 customers) of the bundled demo dataset:

| Model | Accuracy | Precision | Recall | F1 Score | ROC-AUC |
|---|---|---|---|---|---|
| **Logistic Regression (Selected)** | **81.5%** | **70.6%** | **66.4%** | **68.4%** | **0.881** |
| Random Forest | 81.3% | 71.4% | 63.9% | 67.4% | 0.873 |
| Decision Tree | 81.6% | 70.7% | 66.9% | 68.8% | 0.862 |

> **Why Recall and F1 matter:** Missing a customer who is about to churn (False Negative) directly loses recurring revenue, so Recall and F1-Score are tracked alongside Accuracy and ROC-AUC.

---

## Installation

### 1. Clone the repository
```bash
git clone <your-repo-url>
cd customer-churn-prediction
```

### 2. Configure environment variables (optional)
```bash
cp .env.example .env
```

### 3. Install Backend Dependencies
```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate
pip install -r requirements.txt
```

### 4. Install Frontend Dependencies
```bash
cd ../frontend
npm install
```

---

## Running Locally

### Run Backend (Port 8000)
```bash
cd backend
.\.venv\Scripts\uvicorn main:app --reload --port 8000
```
Interactive API docs will be available at `http://localhost:8000/docs`.

### Run Frontend (Port 5173)
```bash
cd frontend
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## Running Tests

### Backend Tests
```bash
pytest tests/test_backend.py -v
```

### Frontend Tests & Build
```bash
cd frontend
npm test
npm run build
```

---

## Future Improvements

- Optional PostgreSQL database integration for multi-user teams
- LLM-generated personalized retention email templates
- Automated scheduled retraining and model drift alerts
- Role-based authentication for enterprise deployments

---

## Author

Built as a clean, portfolio-ready Customer Churn Prediction SaaS application.

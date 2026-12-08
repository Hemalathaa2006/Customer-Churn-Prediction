"""
FastAPI backend entrypoint for the Customer Churn Prediction platform.
Provides clean REST endpoints for datasets, analytics, ML training,
single & batch predictions, SHAP explainability, business insights, and reports.
"""

import io
import os
from contextlib import asynccontextmanager
from datetime import datetime
from typing import Any, Dict, List, Optional

import numpy as np
import pandas as pd
from dotenv import load_dotenv
from fastapi import FastAPI, File, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from data_loader import (
    DatasetValidationError,
    UPLOADED_DATASET_PATH,
    compute_data_quality,
    filter_and_paginate_customers,
    format_customer_record,
    get_clean_scored_base,
    load_demo_dataframe,
    parse_csv_bytes,
    remove_uploaded_dataframe,
    save_uploaded_dataframe,
    validate_dataset_columns,
)
from model import (
    BEST_MODEL_PATH,
    MODEL_REPORT_PATH,
    load_model_bundle,
    load_model_report,
    score_customers_dataframe,
    train_and_evaluate,
)
from prediction import (
    generate_recommendations,
    predict_batch_customers,
    predict_single_customer,
)

load_dotenv()

ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
    ).split(",")
    if origin.strip()
]


class AppState:
    """In-memory state holding active dataset, scored rows, and risk thresholds."""

    def __init__(self) -> None:
        self.raw_df: Optional[pd.DataFrame] = None
        self.scored_df: Optional[pd.DataFrame] = None
        self.quality: Dict[str, Any] = {}
        self.model_report: Dict[str, Any] = {}
        self.is_demo: bool = True
        self.dataset_name: str = "Customer Churn Dataset (customer_churn.csv)"
        self.high_threshold: float = float(os.getenv("HIGH_RISK_THRESHOLD", "0.65"))
        self.medium_threshold: float = float(os.getenv("MEDIUM_RISK_THRESHOLD", "0.35"))


state = AppState()


def _refresh_scored_dataset() -> None:
    """Re-score all customers in the active dataset using the current best model."""
    if state.raw_df is None:
        return
    bundle = load_model_bundle()
    cleaned = get_clean_scored_base(state.raw_df)
    state.scored_df = score_customers_dataframe(
        cleaned,
        bundle["pipeline"],
        high_threshold=state.high_threshold,
        medium_threshold=state.medium_threshold,
    )


def _initialize_demo_and_models(force_retrain: bool = False) -> None:
    """Load demo dataset (or existing uploaded dataset) and ensure ML models are ready."""
    if UPLOADED_DATASET_PATH.exists():
        state.raw_df = pd.read_csv(UPLOADED_DATASET_PATH)
        state.is_demo = False
        state.dataset_name = "Uploaded Customer Dataset"
    else:
        state.raw_df = load_demo_dataframe()
        state.is_demo = True
        state.dataset_name = "Customer Churn Dataset (customer_churn.csv)"

    state.quality = compute_data_quality(state.raw_df, state.is_demo, state.dataset_name)

    if force_retrain or not BEST_MODEL_PATH.exists() or not MODEL_REPORT_PATH.exists():
        state.model_report = train_and_evaluate(state.raw_df)
    else:
        state.model_report = load_model_report()

    _refresh_scored_dataset()


@asynccontextmanager
async def lifespan(_: FastAPI):
    _initialize_demo_and_models(force_retrain=False)
    yield


app = FastAPI(
    title="Customer Churn Prediction API",
    description="AI-powered Customer Churn Prediction, Analytics & Explainability API",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ----------------------------
# Pydantic Request Schemas
# ----------------------------
class PredictCustomerRequest(BaseModel):
    customerID: Optional[str] = "PRED-001"
    gender: str = "Female"
    SeniorCitizen: int = Field(default=0, ge=0, le=1)
    Partner: str = "No"
    Dependents: str = "No"
    tenure: int = Field(default=6, ge=0, le=120)
    PhoneService: str = "Yes"
    MultipleLines: str = "No"
    InternetService: str = "Fiber optic"
    OnlineSecurity: str = "No"
    OnlineBackup: str = "No"
    DeviceProtection: str = "No"
    TechSupport: str = "No"
    StreamingTV: str = "Yes"
    StreamingMovies: str = "Yes"
    Contract: str = "Month-to-month"
    PaperlessBilling: str = "Yes"
    PaymentMethod: str = "Electronic check"
    MonthlyCharges: float = Field(default=85.5, ge=0, le=500)
    TotalCharges: float = Field(default=513.0, ge=0, le=100000)


class SettingsUpdateRequest(BaseModel):
    high_threshold: float = Field(ge=0.45, le=0.95)
    medium_threshold: float = Field(ge=0.15, le=0.60)


class ExplainCustomerRequest(BaseModel):
    customer_id: Optional[str] = None
    customer_data: Optional[Dict[str, Any]] = None


# ----------------------------
# Helper Analytics Functions
# ----------------------------
def _churn_rate_by_column(df: pd.DataFrame, col: str) -> List[Dict[str, Any]]:
    """Compute customer counts and churn rate grouped by a categorical column."""
    grouped = []
    for key, sub in df.groupby(col, dropna=False):
        total = int(len(sub))
        churned = int((sub["Churn"] == "Yes").sum())
        retained = total - churned
        rate = round((churned / total) * 100, 1) if total > 0 else 0.0
        avg_prob = round(float(sub["churn_probability"].mean()) * 100, 1) if total > 0 else 0.0
        grouped.append(
            {
                "name": str(key),
                "total": total,
                "churned": churned,
                "retained": retained,
                "churn_rate": rate,
                "avg_probability": avg_prob,
            }
        )
    grouped.sort(key=lambda x: x["churn_rate"], reverse=True)
    return grouped


def _tenure_buckets(df: pd.DataFrame) -> List[Dict[str, Any]]:
    """Group customers into intuitive tenure ranges."""
    bins = [-1, 6, 12, 24, 48, 200]
    labels = ["0-6 mo", "7-12 mo", "13-24 mo", "25-48 mo", "49+ mo"]
    temp = df.copy()
    temp["tenure_group"] = pd.cut(temp["tenure"], bins=bins, labels=labels)
    rows = []
    for label in labels:
        sub = temp[temp["tenure_group"] == label]
        total = int(len(sub))
        churned = int((sub["Churn"] == "Yes").sum())
        rows.append(
            {
                "name": label,
                "total": total,
                "churned": churned,
                "retained": total - churned,
                "churn_rate": round((churned / total) * 100, 1) if total > 0 else 0.0,
            }
        )
    return rows


def _charge_buckets(df: pd.DataFrame) -> List[Dict[str, Any]]:
    """Group customers by MonthlyCharges tiers."""
    bins = [-1, 35, 65, 90, 1000]
    labels = ["Low (<$35)", "Moderate ($35-$65)", "High ($65-$90)", "Premium ($90+)"]
    temp = df.copy()
    temp["charge_group"] = pd.cut(temp["MonthlyCharges"], bins=bins, labels=labels)
    rows = []
    for label in labels:
        sub = temp[temp["charge_group"] == label]
        total = int(len(sub))
        churned = int((sub["Churn"] == "Yes").sum())
        rows.append(
            {
                "name": label,
                "total": total,
                "churned": churned,
                "retained": total - churned,
                "churn_rate": round((churned / total) * 100, 1) if total > 0 else 0.0,
            }
        )
    return rows


def _build_business_insights(df: pd.DataFrame) -> List[Dict[str, Any]]:
    """Generate actionable, plain-English business insights from the active dataset."""
    insights: List[Dict[str, Any]] = []
    total = len(df) or 1
    high_risk_df = df[df["risk_level"] == "HIGH"]
    high_risk_count = int(len(high_risk_df))
    revenue_at_risk = round(float(high_risk_df["MonthlyCharges"].sum()), 2)

    insights.append(
        {
            "id": "high-risk-pool",
            "priority": "HIGH PRIORITY",
            "title": f"{high_risk_count:,} customers are currently classified as High Risk",
            "finding": (
                f"{round((high_risk_count / total) * 100, 1)}% of your active customer base shows a churn "
                f"probability above {int(state.high_threshold * 100)}%."
            ),
            "metric_label": "Monthly Revenue at Risk",
            "metric_value": f"${revenue_at_risk:,.2f}/mo",
            "impact": f"Protecting just 25% of these accounts saves roughly ${revenue_at_risk * 0.25:,.0f} per month.",
            "recommended_action": "Prioritize proactive retention offers and direct account outreach within 48 hours.",
        }
    )

    mtm = df[df["Contract"] == "Month-to-month"]
    annual = df[df["Contract"] != "Month-to-month"]
    mtm_rate = round((mtm["Churn"] == "Yes").mean() * 100, 1) if len(mtm) else 0.0
    annual_rate = round((annual["Churn"] == "Yes").mean() * 100, 1) if len(annual) else 0.0
    insights.append(
        {
            "id": "contract-risk",
            "priority": "HIGH PRIORITY",
            "title": "Month-to-month customers show substantially higher churn risk",
            "finding": (
                f"Month-to-month accounts churn at {mtm_rate}%, compared to {annual_rate}% "
                "for 1-year and 2-year contract customers."
            ),
            "metric_label": "Month-to-Month Churn Rate",
            "metric_value": f"{mtm_rate}%",
            "impact": "Contract structure is the single strongest controllable lever to stabilize retention.",
            "recommended_action": "Offer a 10–15% loyalty discount or 1 free month to upgrade month-to-month users to annual plans.",
        }
    )

    early = df[df["tenure"] <= 12]
    loyal = df[df["tenure"] > 24]
    early_rate = round((early["Churn"] == "Yes").mean() * 100, 1) if len(early) else 0.0
    loyal_rate = round((loyal["Churn"] == "Yes").mean() * 100, 1) if len(loyal) else 0.0
    insights.append(
        {
            "id": "early-tenure",
            "priority": "MEDIUM PRIORITY",
            "title": "Customers with short tenure (0–12 months) need stronger onboarding",
            "finding": (
                f"Newer customers churn at {early_rate}%, whereas customers staying beyond 24 months "
                f"drop to {loyal_rate}% churn."
            ),
            "metric_label": "First-Year Churn Rate",
            "metric_value": f"{early_rate}%",
            "impact": "Improving first-90-day activation dramatically increases customer lifetime value.",
            "recommended_action": "Introduce guided onboarding check-ins at Day 14, Day 45, and Month 3.",
        }
    )

    high_bill = df[df["MonthlyCharges"] >= 75]
    high_bill_rate = round((high_bill["Churn"] == "Yes").mean() * 100, 1) if len(high_bill) else 0.0
    insights.append(
        {
            "id": "monthly-charges",
            "priority": "MEDIUM PRIORITY",
            "title": "Customers with high monthly charges ($75+) are more price-sensitive",
            "finding": (
                f"{len(high_bill):,} customers pay $75+/month and experience a {high_bill_rate}% churn rate."
            ),
            "metric_label": "High-Charge Churn Rate",
            "metric_value": f"{high_bill_rate}%",
            "impact": "High-ARPU departures disproportionately erode recurring revenue.",
            "recommended_action": "Bundle value-add perks (Tech Support or Online Security) or offer targeted loyalty credits.",
        }
    )

    no_support = df[(df["InternetService"] != "No") & (df["TechSupport"] == "No")]
    with_support = df[(df["InternetService"] != "No") & (df["TechSupport"] == "Yes")]
    no_sup_rate = round((no_support["Churn"] == "Yes").mean() * 100, 1) if len(no_support) else 0.0
    sup_rate = round((with_support["Churn"] == "Yes").mean() * 100, 1) if len(with_support) else 0.0
    insights.append(
        {
            "id": "tech-support",
            "priority": "OPPORTUNITY",
            "title": "Technical support adoption strongly reduces service cancellations",
            "finding": (
                f"Internet subscribers without Tech Support churn at {no_sup_rate}%, compared to "
                f"{sup_rate}% among those with Tech Support."
            ),
            "metric_label": "Support Protection Gap",
            "metric_value": f"{round(no_sup_rate - sup_rate, 1)} pts",
            "impact": "Proactive troubleshooting prevents frustration-driven cancellations.",
            "recommended_action": "Offer a complimentary 3-month Tech Support trial to high-risk Fiber Optic users.",
        }
    )

    return insights


# ----------------------------
# API Routes
# ----------------------------
@app.get("/api/health")
def health_check() -> Dict[str, Any]:
    return {
        "status": "ok",
        "is_demo": state.is_demo,
        "dataset_name": state.dataset_name,
        "customers_loaded": int(len(state.scored_df)) if state.scored_df is not None else 0,
        "selected_model": state.model_report.get("selected_model", "Not trained"),
    }


@app.get("/api/dataset/status")
def dataset_status() -> Dict[str, Any]:
    return {
        "is_demo": state.is_demo,
        "dataset_name": state.dataset_name,
        "quality": state.quality,
        "thresholds": {
            "high": state.high_threshold,
            "medium": state.medium_threshold,
        },
    }


@app.post("/api/dataset/upload")
async def upload_dataset(file: UploadFile = File(...)) -> Dict[str, Any]:
    """Upload a custom customer CSV, validate it, retrain models, and score rows."""
    try:
        content = await file.read()
        raw_df = parse_csv_bytes(content, file.filename or "dataset.csv")
        validate_dataset_columns(raw_df, require_target=False)
    except DatasetValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=400,
            detail="Could not process the uploaded CSV file. Please verify its format and try again.",
        ) from exc

    save_uploaded_dataframe(raw_df)
    state.raw_df = raw_df
    state.is_demo = False
    state.dataset_name = file.filename or "Uploaded Dataset"
    state.quality = compute_data_quality(raw_df, is_demo=False, dataset_name=state.dataset_name)

    # Retrain only if the uploaded dataset includes a valid Churn column with both classes
    retrained = False
    if "Churn" in raw_df.columns:
        churn_vals = raw_df["Churn"].astype(str).str.strip().str.lower().isin(["yes", "1", "true", "churn"])
        if churn_vals.nunique() == 2 and len(raw_df) >= 50:
            state.model_report = train_and_evaluate(raw_df)
            retrained = True

    _refresh_scored_dataset()
    return {
        "message": f"Dataset uploaded successfully — {len(raw_df):,} customers found.",
        "retrained_models": retrained,
        "is_demo": state.is_demo,
        "dataset_name": state.dataset_name,
        "quality": state.quality,
    }


@app.post("/api/dataset/load-demo")
def load_demo_dataset() -> Dict[str, Any]:
    """Reset the active dataset back to the bundled Demo Telco dataset."""
    remove_uploaded_dataframe()
    _initialize_demo_and_models(force_retrain=True)
    return {
        "message": f"Default dataset loaded — {len(state.raw_df):,} customers ready.",
        "is_demo": True,
        "dataset_name": state.dataset_name,
        "quality": state.quality,
    }


@app.get("/api/dashboard")
def get_dashboard() -> Dict[str, Any]:
    """Return KPIs, overview charts, and top high-risk customers for Dashboard."""
    df = state.scored_df
    if df is None:
        raise HTTPException(status_code=500, detail="Dataset is not initialized.")

    total_customers = int(len(df))
    churned_count = int((df["Churn"] == "Yes").sum())
    retained_count = total_customers - churned_count
    churn_rate = round((churned_count / total_customers) * 100, 1) if total_customers else 0.0

    high_risk_df = df[df["risk_level"] == "HIGH"]
    medium_risk_df = df[df["risk_level"] == "MEDIUM"]
    low_risk_df = df[df["risk_level"] == "LOW"]

    high_risk_count = int(len(high_risk_df))
    revenue_at_risk = round(float(high_risk_df["MonthlyCharges"].sum()), 2)
    avg_prob = round(float(df["churn_probability"].mean()) * 100, 1) if total_customers else 0.0

    recent_high_risk = [
        format_customer_record(row)
        for _, row in high_risk_df.sort_values(by="churn_probability", ascending=False)
        .head(6)
        .iterrows()
    ]

    # Probability histogram bins
    prob_bins = [0.0, 0.2, 0.4, 0.6, 0.8, 1.01]
    prob_labels = ["0-20%", "20-40%", "40-60%", "60-80%", "80-100%"]
    prob_counts = pd.cut(df["churn_probability"], bins=prob_bins, labels=prob_labels, include_lowest=True)
    prob_dist = [
        {"range": label, "customers": int((prob_counts == label).sum())}
        for label in prob_labels
    ]

    return {
        "is_demo": state.is_demo,
        "dataset_name": state.dataset_name,
        "kpis": {
            "total_customers": total_customers,
            "churned_customers": churned_count,
            "retained_customers": retained_count,
            "churn_rate": churn_rate,
            "high_risk_customers": high_risk_count,
            "revenue_at_risk": revenue_at_risk,
            "avg_churn_probability": avg_prob,
        },
        "churn_overview": [
            {"name": "Retained", "value": retained_count},
            {"name": "Churned", "value": churned_count},
        ],
        "churn_by_contract": _churn_rate_by_column(df, "Contract"),
        "churn_by_tenure": _tenure_buckets(df),
        "risk_distribution": [
            {"name": "Low Risk", "value": int(len(low_risk_df)), "level": "LOW"},
            {"name": "Medium Risk", "value": int(len(medium_risk_df)), "level": "MEDIUM"},
            {"name": "High Risk", "value": high_risk_count, "level": "HIGH"},
        ],
        "probability_distribution": prob_dist,
        "recent_high_risk": recent_high_risk,
    }


@app.get("/api/customers")
def list_customers(
    search: str = Query(default=""),
    risk_level: str = Query(default="ALL"),
    contract: str = Query(default="ALL"),
    churn_status: str = Query(default="ALL"),
    internet_service: str = Query(default="ALL"),
    sort_by: str = Query(default="churn_probability"),
    sort_order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=15, ge=5, le=100),
) -> Dict[str, Any]:
    if state.scored_df is None:
        raise HTTPException(status_code=500, detail="Dataset is not initialized.")

    paginated = filter_and_paginate_customers(
        state.scored_df,
        search=search,
        risk_level=risk_level,
        contract=contract,
        churn_status=churn_status,
        internet_service=internet_service,
        sort_by=sort_by,
        sort_order=sort_order,
        page=page,
        page_size=page_size,
    )
    return {
        "is_demo": state.is_demo,
        "dataset_name": state.dataset_name,
        "quality": state.quality,
        **paginated,
    }


@app.get("/api/customers/{customer_id}")
def get_customer_detail(customer_id: str) -> Dict[str, Any]:
    """Fetch full customer profile, SHAP explanation, and retention recommendations."""
    if state.scored_df is None:
        raise HTTPException(status_code=500, detail="Dataset is not initialized.")

    matches = state.scored_df[state.scored_df["customerID"] == customer_id]
    if matches.empty:
        raise HTTPException(
            status_code=404,
            detail=f'Customer "{customer_id}" was not found in the active dataset.',
        )

    row = matches.iloc[0]
    customer_dict = format_customer_record(row)
    explanation = predict_single_customer(
        customer_dict,
        high_threshold=state.high_threshold,
        medium_threshold=state.medium_threshold,
    )
    return {
        "customer": customer_dict,
        "prediction": explanation,
    }


@app.get("/api/explorer")
def explore_data(
    column: str = Query(default="Contract"),
    contract_filter: str = Query(default="ALL"),
    risk_filter: str = Query(default="ALL"),
    internet_filter: str = Query(default="ALL"),
) -> Dict[str, Any]:
    """Interactive data explorer endpoint returning grouped stats for any selected column."""
    df = state.scored_df
    if df is None:
        raise HTTPException(status_code=500, detail="Dataset is not initialized.")

    filtered = df.copy()
    if contract_filter != "ALL":
        filtered = filtered[filtered["Contract"] == contract_filter]
    if risk_filter != "ALL":
        filtered = filtered[filtered["risk_level"] == risk_filter]
    if internet_filter != "ALL":
        filtered = filtered[filtered["InternetService"] == internet_filter]

    if len(filtered) == 0:
        return {
            "column": column,
            "total_matching": 0,
            "data": [],
        }

    if column == "tenure":
        chart_data = _tenure_buckets(filtered)
    elif column == "MonthlyCharges":
        chart_data = _charge_buckets(filtered)
    elif column == "SeniorCitizen":
        temp = filtered.copy()
        temp["SeniorCitizen"] = temp["SeniorCitizen"].map({1: "Senior (Yes)", 0: "Non-Senior (No)"})
        chart_data = _churn_rate_by_column(temp, "SeniorCitizen")
    elif column in filtered.columns:
        chart_data = _churn_rate_by_column(filtered, column)
    else:
        raise HTTPException(
            status_code=400,
            detail=f'Column "{column}" is not available for exploration.',
        )

    return {
        "column": column,
        "total_matching": int(len(filtered)),
        "churn_rate_filtered": round((filtered["Churn"] == "Yes").mean() * 100, 1),
        "data": chart_data,
    }


@app.get("/api/analytics")
def get_analytics(
    contract_filter: str = Query(default="ALL"),
    internet_filter: str = Query(default="ALL"),
) -> Dict[str, Any]:
    """Business-focused analytics charts with simple segment filters."""
    df = state.scored_df
    if df is None:
        raise HTTPException(status_code=500, detail="Dataset is not initialized.")

    filtered = df.copy()
    if contract_filter != "ALL":
        filtered = filtered[filtered["Contract"] == contract_filter]
    if internet_filter != "ALL":
        filtered = filtered[filtered["InternetService"] == internet_filter]

    total = int(len(filtered))
    churn_rate = round((filtered["Churn"] == "Yes").mean() * 100, 1) if total else 0.0
    high_risk = int((filtered["risk_level"] == "HIGH").sum())
    avg_monthly = round(float(filtered["MonthlyCharges"].mean()), 2) if total else 0.0

    # High-risk segment breakdown
    high_segments = []
    for (contract_val, inet_val), sub in filtered.groupby(["Contract", "InternetService"]):
        if len(sub) < 10:
            continue
        hr_pct = round((sub["risk_level"] == "HIGH").mean() * 100, 1)
        churn_pct = round((sub["Churn"] == "Yes").mean() * 100, 1)
        high_segments.append(
            {
                "segment": f"{contract_val} · {inet_val}",
                "customers": int(len(sub)),
                "high_risk_pct": hr_pct,
                "churn_rate": churn_pct,
                "avg_charge": round(float(sub["MonthlyCharges"].mean()), 2),
            }
        )
    high_segments.sort(key=lambda x: x["churn_rate"], reverse=True)

    return {
        "is_demo": state.is_demo,
        "summary": {
            "matching_customers": total,
            "overall_churn_rate": churn_rate,
            "high_risk_count": high_risk,
            "avg_monthly_charges": avg_monthly,
        },
        "churn_by_contract": _churn_rate_by_column(filtered, "Contract") if total else [],
        "churn_by_tenure": _tenure_buckets(filtered) if total else [],
        "churn_by_payment": _churn_rate_by_column(filtered, "PaymentMethod") if total else [],
        "churn_by_charges": _charge_buckets(filtered) if total else [],
        "churn_by_internet": _churn_rate_by_column(filtered, "InternetService") if total else [],
        "high_risk_segments": high_segments[:6],
    }


@app.get("/api/models")
def get_model_performance() -> Dict[str, Any]:
    if not state.model_report:
        state.model_report = load_model_report()
    return state.model_report


@app.post("/api/models/train")
def retrain_models() -> Dict[str, Any]:
    if state.raw_df is None:
        raise HTTPException(status_code=400, detail="No dataset loaded to train models.")
    try:
        state.model_report = train_and_evaluate(state.raw_df)
        _refresh_scored_dataset()
        return {
            "message": f"Models retrained successfully. Selected best model: {state.model_report['selected_model']}.",
            "report": state.model_report,
        }
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.post("/api/predict")
def predict_single(request: PredictCustomerRequest) -> Dict[str, Any]:
    try:
        result = predict_single_customer(
            request.model_dump(),
            high_threshold=state.high_threshold,
            medium_threshold=state.medium_threshold,
        )
        return result
    except Exception as exc:
        raise HTTPException(
            status_code=400,
            detail="Unable to run prediction. Please verify the input values and try again.",
        ) from exc


@app.post("/api/predict/batch")
async def predict_batch(file: UploadFile = File(...)) -> Dict[str, Any]:
    try:
        content = await file.read()
        raw_df = parse_csv_bytes(content, file.filename or "batch.csv")
        validate_dataset_columns(raw_df, require_target=False)
        result = predict_batch_customers(
            raw_df,
            high_threshold=state.high_threshold,
            medium_threshold=state.medium_threshold,
        )
        result["filename"] = file.filename
        result["message"] = (
            f"Batch prediction completed — {result['total_customers']:,} customers scored."
        )
        return result
    except DatasetValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=400,
            detail="Batch prediction failed. Please confirm your CSV columns and data types.",
        ) from exc


@app.get("/api/explainability")
def get_explainability(customer_id: Optional[str] = Query(default=None)) -> Dict[str, Any]:
    """Return global feature importance plus SHAP explanation for a selected or top-risk customer."""
    if state.scored_df is None:
        raise HTTPException(status_code=500, detail="Dataset is not initialized.")

    if customer_id:
        matches = state.scored_df[state.scored_df["customerID"] == customer_id]
        if matches.empty:
            raise HTTPException(status_code=404, detail=f'Customer "{customer_id}" not found.')
        target_row = matches.iloc[0]
    else:
        target_row = state.scored_df.sort_values(by="churn_probability", ascending=False).iloc[0]

    customer_dict = format_customer_record(target_row)
    explanation = predict_single_customer(
        customer_dict,
        high_threshold=state.high_threshold,
        medium_threshold=state.medium_threshold,
    )

    sample_customers = [
        {
            "customerID": str(r["customerID"]),
            "risk_level": str(r["risk_level"]),
            "churn_percentage": round(float(r["churn_probability"]) * 100, 1),
            "Contract": str(r["Contract"]),
        }
        for _, r in state.scored_df.sort_values(by="churn_probability", ascending=False)
        .head(12)
        .iterrows()
    ]

    return {
        "selected_model": state.model_report.get("selected_model", "Random Forest"),
        "global_importance": state.model_report.get("feature_importance", []),
        "customer": customer_dict,
        "customer_explanation": explanation,
        "sample_customers": sample_customers,
        "interpretation_guide": (
            "Each bar shows how much a customer attribute pushes the prediction toward leaving "
            "(red/positive values increase churn risk) or staying (green/negative values protect against churn)."
        ),
    }


@app.post("/api/explainability/customer")
def explain_custom_customer(request: ExplainCustomerRequest) -> Dict[str, Any]:
    if request.customer_id and state.scored_df is not None:
        matches = state.scored_df[state.scored_df["customerID"] == request.customer_id]
        if matches.empty:
            raise HTTPException(status_code=404, detail=f'Customer "{request.customer_id}" not found.')
        customer_dict = format_customer_record(matches.iloc[0])
    elif request.customer_data:
        customer_dict = request.customer_data
    else:
        raise HTTPException(status_code=400, detail="Provide either customer_id or customer_data.")

    return predict_single_customer(
        customer_dict,
        high_threshold=state.high_threshold,
        medium_threshold=state.medium_threshold,
    )


@app.get("/api/insights")
def get_insights() -> Dict[str, Any]:
    if state.scored_df is None:
        raise HTTPException(status_code=500, detail="Dataset is not initialized.")

    insights = _build_business_insights(state.scored_df)
    playbook = [
        {
            "trigger": "High Monthly Charges ($75+)",
            "recommendation": "Offer a personalized pricing tier or targeted 10% loyalty credit.",
            "expected_effect": "Reduces bill-shock cancellations",
        },
        {
            "trigger": "Month-to-Month Contract",
            "recommendation": "Present an annual-plan upgrade incentive (e.g., 1 month free).",
            "expected_effect": "Locks in 12-month retention stability",
        },
        {
            "trigger": "Low Tenure (0–12 Months)",
            "recommendation": "Deliver proactive onboarding check-ins and usage tips.",
            "expected_effect": "Builds early product stickiness",
        },
        {
            "trigger": "No Technical Support",
            "recommendation": "Provide a complimentary 90-day Tech Support trial.",
            "expected_effect": "Prevents unresolved service frustration",
        },
        {
            "trigger": "High Churn Probability (65%+)",
            "recommendation": "Prioritize immediate outreach by a dedicated retention specialist.",
            "expected_effect": "Captures at-risk revenue before cancellation",
        },
    ]

    return {
        "is_demo": state.is_demo,
        "insights": insights,
        "retention_playbook": playbook,
    }


@app.get("/api/reports/summary")
def get_report_summary() -> Dict[str, Any]:
    if state.scored_df is None:
        raise HTTPException(status_code=500, detail="Dataset is not initialized.")

    df = state.scored_df
    total = int(len(df))
    churned = int((df["Churn"] == "Yes").sum())
    churn_rate = round((churned / total) * 100, 1) if total else 0.0
    high_risk = df[df["risk_level"] == "HIGH"]
    high_count = int(len(high_risk))
    revenue_at_risk = round(float(high_risk["MonthlyCharges"].sum()), 2)

    top_high_risk = [
        format_customer_record(row)
        for _, row in high_risk.sort_values(by="churn_probability", ascending=False)
        .head(10)
        .iterrows()
    ]

    return {
        "generated_at": datetime.now().strftime("%Y-%m-%d %H:%M"),
        "is_demo": state.is_demo,
        "dataset_summary": {
            "dataset_name": state.dataset_name,
            "total_customers": total,
            "churned_customers": churned,
            "churn_rate": churn_rate,
            "high_risk_customers": high_count,
            "revenue_at_risk": revenue_at_risk,
        },
        "model_performance": state.model_report,
        "important_factors": state.model_report.get("feature_importance", [])[:6],
        "recommendations": _build_business_insights(df),
        "top_high_risk_customers": top_high_risk,
    }


@app.get("/api/reports/download/csv")
def download_high_risk_csv() -> StreamingResponse:
    """Download high-risk customers with recommended actions as a CSV file."""
    if state.scored_df is None:
        raise HTTPException(status_code=500, detail="Dataset is not initialized.")

    export_df = state.scored_df.sort_values(by="churn_probability", ascending=False).copy()
    export_df["churn_percentage"] = (export_df["churn_probability"] * 100).round(1)
    export_df["recommended_action"] = export_df.apply(
        lambda r: generate_recommendations(r, float(r["churn_probability"]), str(r["risk_level"]))[0]["action"],
        axis=1,
    )

    cols = [
        "customerID",
        "tenure",
        "Contract",
        "InternetService",
        "PaymentMethod",
        "MonthlyCharges",
        "TotalCharges",
        "Churn",
        "churn_percentage",
        "risk_level",
        "top_reason",
        "recommended_action",
    ]
    buf = io.StringIO()
    export_df[cols].to_csv(buf, index=False)
    buf.seek(0)

    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=churn_risk_report.csv"},
    )


def build_pdf_bytes() -> bytes:
    """Build the Executive Churn Summary PDF bytes using ReportLab."""
    summary = get_report_summary()
    ds = summary["dataset_summary"]
    mp = summary["model_performance"]

    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter, topMargin=40, bottomMargin=40)
    styles = getSampleStyleSheet()
    elements = []

    elements.append(Paragraph("Customer Churn Prediction — Executive Report", styles["Title"]))
    elements.append(
        Paragraph(
            f"Generated: {summary['generated_at']} | Dataset: {ds['dataset_name']}",
            styles["Normal"],
        )
    )
    elements.append(Spacer(1, 14))

    elements.append(Paragraph("1. Dataset & Risk Overview", styles["Heading2"]))
    overview_data = [
        ["Metric", "Value"],
        ["Total Customers", f"{ds['total_customers']:,}"],
        ["Historical Churned Customers", f"{ds['churned_customers']:,} ({ds['churn_rate']}%)"],
        ["High-Risk Customers Identified", f"{ds['high_risk_customers']:,}"],
        ["Estimated Monthly Revenue at Risk", f"${ds['revenue_at_risk']:,.2f}"],
    ]
    overview_table = Table(overview_data, colWidths=[250, 220])
    overview_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1E293B")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
                ("PADDING", (0, 0), (-1, -1), 6),
            ]
        )
    )
    elements.append(overview_table)
    elements.append(Spacer(1, 14))

    elements.append(
        Paragraph(f"2. Selected ML Model: {mp.get('selected_model', 'N/A')}", styles["Heading2"])
    )
    model_rows = [["Model", "Accuracy", "Precision", "Recall", "F1", "ROC-AUC"]]
    for m in mp.get("comparison", []):
        tag = " (Selected)" if m.get("selected") else ""
        model_rows.append(
            [
                f"{m['model']}{tag}",
                f"{m['accuracy']*100:.1f}%",
                f"{m['precision']*100:.1f}%",
                f"{m['recall']*100:.1f}%",
                f"{m['f1']*100:.1f}%",
                f"{m['roc_auc']:.3f}",
            ]
        )
    model_table = Table(model_rows, colWidths=[145, 65, 65, 65, 60, 70])
    model_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1E293B")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
                ("PADDING", (0, 0), (-1, -1), 5),
            ]
        )
    )
    elements.append(model_table)
    elements.append(Spacer(1, 14))

    elements.append(Paragraph("3. Key Churn Drivers", styles["Heading2"]))
    for idx, feat in enumerate(summary["important_factors"], start=1):
        elements.append(
            Paragraph(f"{idx}. {feat['label']} — {feat['importance']}% relative impact", styles["Normal"])
        )
    elements.append(Spacer(1, 14))

    elements.append(Paragraph("4. Business Recommendations", styles["Heading2"]))
    for rec in summary["recommendations"]:
        elements.append(
            Paragraph(
                f"<b>[{rec['priority']}] {rec['title']}:</b> {rec['recommended_action']}",
                styles["Normal"],
            )
        )
        elements.append(Spacer(1, 6))

    doc.build(elements)
    return buffer.getvalue()


@app.get("/api/reports/download/pdf")
def download_pdf_report() -> StreamingResponse:
    """Generate a clean Executive Churn Summary PDF report using ReportLab."""
    pdf_bytes = build_pdf_bytes()
    return StreamingResponse(
        io.BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=customer_churn_executive_report.pdf"},
    )


@app.get("/api/settings")
def get_settings() -> Dict[str, Any]:
    return {
        "high_threshold": state.high_threshold,
        "medium_threshold": state.medium_threshold,
        "is_demo": state.is_demo,
        "dataset_name": state.dataset_name,
        "selected_model": state.model_report.get("selected_model", ""),
    }


@app.post("/api/settings")
def update_settings(payload: SettingsUpdateRequest) -> Dict[str, Any]:
    if payload.medium_threshold >= payload.high_threshold:
        raise HTTPException(
            status_code=400,
            detail="Medium risk threshold must be lower than High risk threshold.",
        )
    state.high_threshold = payload.high_threshold
    state.medium_threshold = payload.medium_threshold
    _refresh_scored_dataset()
    return {
        "message": "Risk thresholds updated and customer scores refreshed.",
        "high_threshold": state.high_threshold,
        "medium_threshold": state.medium_threshold,
    }

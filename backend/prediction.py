"""
Prediction, SHAP explainability, and rule-based retention recommendations.
"""

from typing import Any, Dict, List, Tuple
import numpy as np
import pandas as pd
import shap

from model import assign_risk_level, load_model_bundle
from preprocessing import (
    ENGINEERED_NUMERIC_COLUMNS,
    FEATURE_COLUMNS,
    clean_dataframe,
    extract_parent_feature,
    get_feature_display_name,
)


def _format_feature_value(feature: str, row: pd.Series) -> str:
    """Format a customer's feature value for clear display in explanations."""
    val = row.get(feature, "")
    if feature in ["MonthlyCharges", "TotalCharges", "avg_monthly_spend"]:
        return f"${float(val):.2f}"
    if feature == "tenure":
        months = int(round(float(val)))
        return f"{months} month{'s' if months != 1 else ''}"
    if feature == "SeniorCitizen":
        return "Yes" if int(val) == 1 else "No"
    if feature == "service_count":
        return f"{int(round(float(val)))} services"
    return str(val)


def _compute_shap_contributions(
    pipeline: Any,
    model_name: str,
    background_X: pd.DataFrame,
    row_X: pd.DataFrame,
    full_row: pd.Series,
) -> List[Dict[str, Any]]:
    """
    Compute per-feature SHAP contributions for a single customer row and aggregate
    one-hot encoded columns back to human-readable parent features.
    """
    preprocessor = pipeline.named_steps["preprocessor"]
    classifier = pipeline.named_steps["classifier"]

    X_row_trans = preprocessor.transform(row_X)
    encoded_names = list(preprocessor.get_feature_names_out())

    try:
        if model_name in ("Random Forest", "Decision Tree"):
            explainer = shap.TreeExplainer(classifier)
            shap_vals = explainer.shap_values(X_row_trans)
            # Handle binary classification output shapes across SHAP versions
            if isinstance(shap_vals, list):
                row_shap = np.asarray(shap_vals[1])[0]
            else:
                arr = np.asarray(shap_vals)
                if arr.ndim == 3:
                    row_shap = arr[0, :, 1]
                else:
                    row_shap = arr[0]
        else:
            X_bg_trans = preprocessor.transform(background_X)
            explainer = shap.LinearExplainer(classifier, X_bg_trans)
            shap_vals = explainer.shap_values(X_row_trans)
            row_shap = np.asarray(shap_vals)[0]
    except Exception:
        # Clean fallback using feature importance * deviation if SHAP hits an edge case
        if hasattr(classifier, "coef_"):
            row_shap = np.asarray(classifier.coef_[0]) * np.asarray(X_row_trans[0])
        elif hasattr(classifier, "feature_importances_"):
            row_shap = np.asarray(classifier.feature_importances_) * np.asarray(X_row_trans[0])
        else:
            row_shap = np.zeros(len(encoded_names))

    grouped: Dict[str, float] = {}
    for enc_name, val in zip(encoded_names, row_shap):
        parent = extract_parent_feature(enc_name)
        grouped[parent] = grouped.get(parent, 0.0) + float(val)

    factors = []
    for feat, impact in grouped.items():
        if feat in ("avg_monthly_spend",):
            # Keep explanation focused on direct customer attributes users understand
            continue
        factors.append(
            {
                "feature": feat,
                "label": get_feature_display_name(feat),
                "value": _format_feature_value(feat, full_row),
                "impact": round(impact, 4),
                "direction": "increases_risk" if impact >= 0 else "reduces_risk",
            }
        )

    factors.sort(key=lambda item: abs(item["impact"]), reverse=True)
    return factors


def generate_recommendations(row: pd.Series, probability: float, risk_level: str) -> List[Dict[str, str]]:
    """
    Rule-based retention recommendation engine.
    Structured cleanly so AI-generated recommendations can be plugged in later.
    """
    recs: List[Dict[str, str]] = []

    contract = str(row.get("Contract", ""))
    monthly = float(row.get("MonthlyCharges", 0.0))
    tenure = float(row.get("tenure", 0.0))
    tech_support = str(row.get("TechSupport", ""))
    online_sec = str(row.get("OnlineSecurity", ""))
    payment = str(row.get("PaymentMethod", ""))
    internet = str(row.get("InternetService", ""))

    if contract == "Month-to-month":
        recs.append(
            {
                "title": "Offer Annual Contract Incentive",
                "reason": "Month-to-month customers leave at a significantly higher rate.",
                "action": "Provide a 10–15% loyalty discount or 1 free month for switching to a 1-year plan.",
                "priority": "High",
            }
        )

    if monthly >= 75.0:
        recs.append(
            {
                "title": "Personalized Pricing Review",
                "reason": f"Monthly charges (${monthly:.2f}) are above the typical comfort threshold.",
                "action": "Offer a right-sized bundle or temporary promotional credit to reduce bill shock.",
                "priority": "High",
            }
        )

    if tenure <= 12:
        recs.append(
            {
                "title": "Early-Stage Onboarding Check-In",
                "reason": f"Customer is still early in their lifecycle ({int(tenure)} months).",
                "action": "Schedule a proactive customer success call and share an early-tenure loyalty perk.",
                "priority": "Medium",
            }
        )

    if internet != "No" and (tech_support == "No" or online_sec == "No"):
        recs.append(
            {
                "title": "Complimentary Support & Security Trial",
                "reason": "Customers without Tech Support or Online Security churn more frequently.",
                "action": "Offer 3 months of free Tech Support or Online Security add-on protection.",
                "priority": "Medium",
            }
        )

    if payment == "Electronic check":
        recs.append(
            {
                "title": "Encourage Auto-Pay Enrollment",
                "reason": "Electronic check users exhibit higher voluntary and payment-friction churn.",
                "action": "Offer a $5/month credit for enrolling in automatic bank transfer or credit card billing.",
                "priority": "Low",
            }
        )

    if risk_level == "HIGH" and not recs:
        recs.append(
            {
                "title": "Priority Retention Outreach",
                "reason": f"Overall churn probability is {round(probability * 100)}%.",
                "action": "Assign customer to a retention specialist for personalized outreach within 48 hours.",
                "priority": "High",
            }
        )

    if not recs:
        recs.append(
            {
                "title": "Maintain Engagement & Advocacy",
                "reason": "Customer currently shows stable retention indicators.",
                "action": "Continue regular satisfaction check-ins and invite to referral rewards program.",
                "priority": "Low",
            }
        )

    return recs[:4]


def _human_factor_bullet(factor: Dict[str, Any]) -> str:
    """Create a plain-English summary bullet from a SHAP factor."""
    label = factor["label"]
    val = factor["value"]
    prefix = "+" if factor["impact"] >= 0 else "-"
    return f"{prefix} {label}: {val}"


def predict_single_customer(
    customer_data: Dict[str, Any],
    high_threshold: float = 0.65,
    medium_threshold: float = 0.35,
) -> Dict[str, Any]:
    """Run ML prediction, SHAP explanation, and retention recommendations for one customer."""
    bundle = load_model_bundle()
    pipeline = bundle["pipeline"]
    model_name = bundle["model_name"]
    background_X = bundle["background_X"]

    raw_df = pd.DataFrame([customer_data])
    cleaned = clean_dataframe(raw_df, is_training=False)
    row_X = cleaned[FEATURE_COLUMNS + ENGINEERED_NUMERIC_COLUMNS]
    full_row = cleaned.iloc[0]

    prob = float(pipeline.predict_proba(row_X)[0, 1])
    risk_level = assign_risk_level(prob, high_threshold, medium_threshold)
    confidence = round(max(prob, 1.0 - prob) * 100, 1)

    factors = _compute_shap_contributions(pipeline, model_name, background_X, row_X, full_row)
    positive_factors = [f for f in factors if f["impact"] > 0][:4]
    negative_factors = [f for f in factors if f["impact"] < 0][:4]
    recommendations = generate_recommendations(full_row, prob, risk_level)

    main_risk_factors = [_human_factor_bullet(f) for f in positive_factors]
    protective_factors = [_human_factor_bullet(f) for f in negative_factors]

    return {
        "customerID": str(full_row.get("customerID", "NEW-CUSTOMER")),
        "model_used": model_name,
        "churn_probability": round(prob, 4),
        "churn_percentage": round(prob * 100, 1),
        "risk_level": risk_level,
        "confidence": confidence,
        "factors": factors[:8],
        "positive_factors": positive_factors,
        "negative_factors": negative_factors,
        "main_risk_factors": main_risk_factors,
        "protective_factors": protective_factors,
        "recommendations": recommendations,
        "recommended_action": recommendations[0]["action"] if recommendations else "",
    }


def predict_batch_customers(
    raw_df: pd.DataFrame,
    high_threshold: float = 0.65,
    medium_threshold: float = 0.35,
) -> Dict[str, Any]:
    """Run batch predictions for an uploaded DataFrame and return structured results."""
    bundle = load_model_bundle()
    pipeline = bundle["pipeline"]
    model_name = bundle["model_name"]

    cleaned = clean_dataframe(raw_df, is_training=False)
    X = cleaned[FEATURE_COLUMNS + ENGINEERED_NUMERIC_COLUMNS]
    probs = pipeline.predict_proba(X)[:, 1]

    results: List[Dict[str, Any]] = []
    for idx, prob in enumerate(probs):
        p = float(prob)
        row = cleaned.iloc[idx]
        risk = assign_risk_level(p, high_threshold, medium_threshold)
        recs = generate_recommendations(row, p, risk)
        results.append(
            {
                "customerID": str(row["customerID"]),
                "tenure": int(round(float(row["tenure"]))),
                "Contract": str(row["Contract"]),
                "MonthlyCharges": round(float(row["MonthlyCharges"]), 2),
                "InternetService": str(row["InternetService"]),
                "churn_probability": round(p, 4),
                "churn_percentage": round(p * 100, 1),
                "risk_level": risk,
                "recommended_action": recs[0]["action"] if recs else "",
            }
        )

    high_count = sum(1 for r in results if r["risk_level"] == "HIGH")
    medium_count = sum(1 for r in results if r["risk_level"] == "MEDIUM")
    low_count = sum(1 for r in results if r["risk_level"] == "LOW")
    avg_prob = round(float(np.mean(probs)) * 100, 1) if len(probs) > 0 else 0.0

    return {
        "model_used": model_name,
        "total_customers": len(results),
        "high_risk_count": high_count,
        "medium_risk_count": medium_count,
        "low_risk_count": low_count,
        "average_churn_probability": avg_prob,
        "results": results,
    }

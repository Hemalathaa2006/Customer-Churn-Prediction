"""
Machine Learning pipeline: model training, evaluation, comparison, and persistence.
Trains Logistic Regression, Decision Tree, and Random Forest on real data
and selects the best model based on ROC-AUC and F1 Score.
"""

import json
from pathlib import Path
from typing import Any, Dict, List, Tuple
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
    roc_auc_score,
    roc_curve,
)
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.tree import DecisionTreeClassifier

from preprocessing import (
    build_preprocessor,
    extract_parent_feature,
    get_feature_display_name,
    prepare_training_data,
)

MODELS_DIR = Path(__file__).resolve().parent / "models"
BEST_MODEL_PATH = MODELS_DIR / "best_model.joblib"
MODEL_REPORT_PATH = MODELS_DIR / "model_report.json"


def _build_candidate_models() -> Dict[str, Any]:
    """Return beginner-friendly candidate classifiers with sensible defaults."""
    return {
        "Logistic Regression": LogisticRegression(
            max_iter=1000, random_state=42
        ),
        "Decision Tree": DecisionTreeClassifier(
            max_depth=6, min_samples_leaf=20, random_state=42
        ),
        "Random Forest": RandomForestClassifier(
            n_estimators=150,
            max_depth=10,
            min_samples_leaf=8,
            random_state=42,
            n_jobs=-1,
        ),
    }


def _compute_feature_importance(pipeline: Pipeline) -> List[Dict[str, Any]]:
    """
    Extract feature importance from the trained pipeline and aggregate
    one-hot encoded columns back to their original feature names.
    """
    preprocessor = pipeline.named_steps["preprocessor"]
    classifier = pipeline.named_steps["classifier"]
    encoded_names = list(preprocessor.get_feature_names_out())

    if hasattr(classifier, "feature_importances_"):
        raw_scores = np.abs(classifier.feature_importances_)
    elif hasattr(classifier, "coef_"):
        raw_scores = np.abs(classifier.coef_[0])
    else:
        raw_scores = np.ones(len(encoded_names))

    grouped: Dict[str, float] = {}
    for enc_name, score in zip(encoded_names, raw_scores):
        parent = extract_parent_feature(enc_name)
        grouped[parent] = grouped.get(parent, 0.0) + float(score)

    total = sum(grouped.values()) or 1.0
    items = [
        {
            "feature": feat,
            "label": get_feature_display_name(feat),
            "importance": round((val / total) * 100, 2),
        }
        for feat, val in grouped.items()
    ]
    items.sort(key=lambda x: x["importance"], reverse=True)
    return items[:10]


def _downsample_roc_curve(y_true: np.ndarray, y_prob: np.ndarray, points: int = 25) -> List[Dict[str, float]]:
    """Convert ROC curve coordinates into a compact list for Recharts plotting."""
    fpr, tpr, _ = roc_curve(y_true, y_prob)
    if len(fpr) <= points:
        indices = range(len(fpr))
    else:
        indices = np.linspace(0, len(fpr) - 1, points, dtype=int)
    return [
        {"fpr": round(float(fpr[i]), 3), "tpr": round(float(tpr[i]), 3)}
        for i in indices
    ]


def train_and_evaluate(raw_df: pd.DataFrame) -> Dict[str, Any]:
    """
    Train all candidate models on the provided dataset, evaluate them on a held-out
    20% test set, save the best pipeline, and return the full comparison report.
    """
    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    X, y, _ = prepare_training_data(raw_df)

    if y.nunique() < 2:
        raise ValueError(
            "Dataset must contain both churned (Yes) and retained (No) customers to train models."
        )

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    candidates = _build_candidate_models()
    comparison: List[Dict[str, Any]] = []
    trained_pipelines: Dict[str, Pipeline] = {}
    roc_curves: Dict[str, List[Dict[str, float]]] = {}
    confusion_matrices: Dict[str, Dict[str, int]] = {}
    feature_importances: Dict[str, List[Dict[str, Any]]] = {}

    for name, estimator in candidates.items():
        pipeline = Pipeline(
            steps=[
                ("preprocessor", build_preprocessor()),
                ("classifier", estimator),
            ]
        )
        pipeline.fit(X_train, y_train)
        y_pred = pipeline.predict(X_test)
        y_prob = pipeline.predict_proba(X_test)[:, 1]

        acc = float(accuracy_score(y_test, y_pred))
        prec = float(precision_score(y_test, y_pred, zero_division=0))
        rec = float(recall_score(y_test, y_pred, zero_division=0))
        f1 = float(f1_score(y_test, y_pred, zero_division=0))
        auc = float(roc_auc_score(y_test, y_prob))
        tn, fp, fn, tp = confusion_matrix(y_test, y_pred).ravel()

        comparison.append(
            {
                "model": name,
                "accuracy": round(acc, 4),
                "precision": round(prec, 4),
                "recall": round(rec, 4),
                "f1": round(f1, 4),
                "roc_auc": round(auc, 4),
            }
        )
        trained_pipelines[name] = pipeline
        roc_curves[name] = _downsample_roc_curve(y_test.to_numpy(), y_prob)
        confusion_matrices[name] = {
            "tn": int(tn),
            "fp": int(fp),
            "fn": int(fn),
            "tp": int(tp),
        }
        feature_importances[name] = _compute_feature_importance(pipeline)

    # Select best model by ROC-AUC, breaking ties by F1 Score
    best_entry = max(comparison, key=lambda m: (m["roc_auc"], m["f1"]))
    best_model_name = best_entry["model"]
    best_pipeline = trained_pipelines[best_model_name]

    for entry in comparison:
        entry["selected"] = entry["model"] == best_model_name

    # Save trained pipeline & background sample for SHAP explainability
    background_sample = X_train.sample(min(100, len(X_train)), random_state=42)
    joblib.dump(
        {
            "pipeline": best_pipeline,
            "model_name": best_model_name,
            "background_X": background_sample,
        },
        BEST_MODEL_PATH,
    )

    report = {
        "selected_model": best_model_name,
        "train_rows": int(len(X_train)),
        "test_rows": int(len(X_test)),
        "churn_rate_train": round(float(y_train.mean()), 4),
        "comparison": comparison,
        "confusion_matrix": confusion_matrices[best_model_name],
        "roc_curves": roc_curves,
        "feature_importance": feature_importances[best_model_name],
        "why_metrics_matter": (
            "In customer churn prediction, Recall is critical because missing a customer who is "
            "about to leave (False Negative) results in lost recurring revenue, while F1-Score "
            "balances catching true churners without flooding loyal customers with unnecessary discounts."
        ),
    }

    with open(MODEL_REPORT_PATH, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2)

    return report


def load_model_bundle() -> Dict[str, Any]:
    """Load the saved best model pipeline and SHAP background sample."""
    if not BEST_MODEL_PATH.exists():
        raise FileNotFoundError("Trained model artifact not found. Please train the model first.")
    return joblib.load(BEST_MODEL_PATH)


def load_model_report() -> Dict[str, Any]:
    """Load saved model evaluation metrics JSON."""
    if not MODEL_REPORT_PATH.exists():
        raise FileNotFoundError("Model evaluation report not found. Please train the model first.")
    with open(MODEL_REPORT_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def assign_risk_level(probability: float, high_threshold: float = 0.65, medium_threshold: float = 0.35) -> str:
    """Classify a churn probability (0-1) into LOW, MEDIUM, or HIGH risk."""
    if probability >= high_threshold:
        return "HIGH"
    if probability >= medium_threshold:
        return "MEDIUM"
    return "LOW"


def quick_top_reason(row: pd.Series) -> str:
    """Fast, human-readable primary reason summary for table previews."""
    reasons: List[str] = []
    if str(row.get("Contract", "")) == "Month-to-month":
        reasons.append("Month-to-month contract")
    if float(row.get("tenure", 0)) <= 12:
        reasons.append("Short tenure")
    if float(row.get("MonthlyCharges", 0)) >= 75:
        reasons.append("High monthly charges")
    if str(row.get("InternetService", "")) == "Fiber optic" and str(row.get("TechSupport", "")) == "No":
        reasons.append("No tech support")
    if str(row.get("PaymentMethod", "")) == "Electronic check":
        reasons.append("Electronic check billing")
    if not reasons:
        if float(row.get("tenure", 0)) >= 36:
            return "Long-term loyal customer"
        return "Balanced service & billing profile"
    return " + ".join(reasons[:2])


def score_customers_dataframe(
    cleaned_df: pd.DataFrame,
    pipeline: Pipeline,
    high_threshold: float = 0.65,
    medium_threshold: float = 0.35,
) -> pd.DataFrame:
    """Score every customer in a cleaned DataFrame with probability and risk level."""
    from preprocessing import ENGINEERED_NUMERIC_COLUMNS, FEATURE_COLUMNS

    scored = cleaned_df.copy()
    X = scored[FEATURE_COLUMNS + ENGINEERED_NUMERIC_COLUMNS]
    probs = pipeline.predict_proba(X)[:, 1]
    scored["churn_probability"] = np.round(probs, 4)
    scored["risk_level"] = [
        assign_risk_level(float(p), high_threshold, medium_threshold) for p in probs
    ]
    scored["top_reason"] = scored.apply(quick_top_reason, axis=1)
    return scored

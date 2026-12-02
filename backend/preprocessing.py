"""
Data preprocessing and feature engineering for Customer Churn Prediction.
Keeps transformations simple, reproducible, and beginner-friendly.
"""

from typing import Dict, List, Tuple
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

# Core columns expected in customer churn datasets
FEATURE_COLUMNS: List[str] = [
    "gender",
    "SeniorCitizen",
    "Partner",
    "Dependents",
    "tenure",
    "PhoneService",
    "MultipleLines",
    "InternetService",
    "OnlineSecurity",
    "OnlineBackup",
    "DeviceProtection",
    "TechSupport",
    "StreamingTV",
    "StreamingMovies",
    "Contract",
    "PaperlessBilling",
    "PaymentMethod",
    "MonthlyCharges",
    "TotalCharges",
]

REQUIRED_PREDICTION_COLUMNS: List[str] = [
    "tenure",
    "Contract",
    "MonthlyCharges",
    "InternetService",
    "PaymentMethod",
]

TARGET_COLUMN = "Churn"

NUMERIC_BASE_COLUMNS: List[str] = ["SeniorCitizen", "tenure", "MonthlyCharges", "TotalCharges"]

ENGINEERED_NUMERIC_COLUMNS: List[str] = ["service_count", "avg_monthly_spend"]

ALL_NUMERIC_COLUMNS: List[str] = NUMERIC_BASE_COLUMNS + ENGINEERED_NUMERIC_COLUMNS

CATEGORICAL_COLUMNS: List[str] = [
    col for col in FEATURE_COLUMNS if col not in NUMERIC_BASE_COLUMNS
]

ADDON_SERVICE_COLUMNS: List[str] = [
    "OnlineSecurity",
    "OnlineBackup",
    "DeviceProtection",
    "TechSupport",
    "StreamingTV",
    "StreamingMovies",
]

# Human-friendly display labels for features
FEATURE_LABELS: Dict[str, str] = {
    "gender": "Gender",
    "SeniorCitizen": "Senior Citizen",
    "Partner": "Has Partner",
    "Dependents": "Has Dependents",
    "tenure": "Tenure (Months)",
    "PhoneService": "Phone Service",
    "MultipleLines": "Multiple Lines",
    "InternetService": "Internet Service",
    "OnlineSecurity": "Online Security",
    "OnlineBackup": "Online Backup",
    "DeviceProtection": "Device Protection",
    "TechSupport": "Tech Support",
    "StreamingTV": "Streaming TV",
    "StreamingMovies": "Streaming Movies",
    "Contract": "Contract Type",
    "PaperlessBilling": "Paperless Billing",
    "PaymentMethod": "Payment Method",
    "MonthlyCharges": "Monthly Charges",
    "TotalCharges": "Total Charges",
    "service_count": "Active Add-On Services",
    "avg_monthly_spend": "Avg. Monthly Spend",
}

DEFAULT_CUSTOMER_VALUES: Dict[str, object] = {
    "gender": "Female",
    "SeniorCitizen": 0,
    "Partner": "No",
    "Dependents": "No",
    "tenure": 12,
    "PhoneService": "Yes",
    "MultipleLines": "No",
    "InternetService": "Fiber optic",
    "OnlineSecurity": "No",
    "OnlineBackup": "No",
    "DeviceProtection": "No",
    "TechSupport": "No",
    "StreamingTV": "No",
    "StreamingMovies": "No",
    "Contract": "Month-to-month",
    "PaperlessBilling": "Yes",
    "PaymentMethod": "Electronic check",
    "MonthlyCharges": 70.0,
    "TotalCharges": 840.0,
}


def clean_dataframe(df: pd.DataFrame, is_training: bool = False) -> pd.DataFrame:
    """
    Clean raw customer data, fill missing optional columns with defaults,
    convert numeric columns safely, and add helpful engineered features.
    """
    cleaned = df.copy()

    # Strip accidental whitespace in column names
    cleaned.columns = [str(col).strip() for col in cleaned.columns]

    # Ensure customerID exists for tracking rows
    if "customerID" not in cleaned.columns:
        cleaned["customerID"] = [f"CUST-{idx + 1:04d}" for idx in range(len(cleaned))]
    else:
        cleaned["customerID"] = cleaned["customerID"].fillna("").astype(str).str.strip()
        empty_mask = cleaned["customerID"] == ""
        if empty_mask.any():
            cleaned.loc[empty_mask, "customerID"] = [
                f"CUST-{i + 1:04d}" for i in cleaned.index[empty_mask]
            ]

    # Fill missing optional feature columns using sensible defaults
    for col in FEATURE_COLUMNS:
        if col not in cleaned.columns:
            cleaned[col] = DEFAULT_CUSTOMER_VALUES[col]

    # Coerce numeric columns cleanly (e.g., blank strings in TotalCharges become NaN)
    for col in ["SeniorCitizen", "tenure", "MonthlyCharges", "TotalCharges"]:
        cleaned[col] = pd.to_numeric(cleaned[col], errors="coerce")

    # Fill missing TotalCharges using tenure * MonthlyCharges when possible
    missing_total = cleaned["TotalCharges"].isna()
    if missing_total.any():
        estimated_total = cleaned.loc[missing_total, "tenure"].fillna(0) * cleaned.loc[
            missing_total, "MonthlyCharges"
        ].fillna(0)
        cleaned.loc[missing_total, "TotalCharges"] = estimated_total

    # Ensure categorical columns are clean strings
    for col in CATEGORICAL_COLUMNS:
        cleaned[col] = cleaned[col].replace("", np.nan)
        cleaned[col] = cleaned[col].fillna(DEFAULT_CUSTOMER_VALUES[col]).astype(str).str.strip()

    # Feature engineering: count active add-on services
    service_count = pd.Series(0, index=cleaned.index, dtype=float)
    for col in ADDON_SERVICE_COLUMNS:
        service_count += (cleaned[col].str.lower() == "yes").astype(float)
    cleaned["service_count"] = service_count

    # Feature engineering: average monthly spend over customer lifetime
    safe_tenure = cleaned["tenure"].fillna(0).clip(lower=1)
    cleaned["avg_monthly_spend"] = (
        cleaned["TotalCharges"].fillna(cleaned["MonthlyCharges"].fillna(0)) / safe_tenure
    ).round(2)

    if is_training and TARGET_COLUMN in cleaned.columns:
        cleaned[TARGET_COLUMN] = (
            cleaned[TARGET_COLUMN].astype(str).str.strip().str.lower().isin(["yes", "1", "true", "churn"])
        ).astype(int)

    return cleaned


def build_preprocessor() -> ColumnTransformer:
    """
    Create a Scikit-learn ColumnTransformer that imputes and scales numeric
    features and one-hot encodes categorical features.
    """
    numeric_pipeline = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="median")),
            ("scaler", StandardScaler()),
        ]
    )

    categorical_pipeline = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="most_frequent")),
            ("encoder", OneHotEncoder(handle_unknown="ignore", sparse_output=False)),
        ]
    )

    return ColumnTransformer(
        transformers=[
            ("num", numeric_pipeline, ALL_NUMERIC_COLUMNS),
            ("cat", categorical_pipeline, CATEGORICAL_COLUMNS),
        ],
        remainder="drop",
    )


def extract_parent_feature(encoded_name: str) -> str:
    """
    Map a ColumnTransformer output feature name (e.g. 'cat__Contract_Month-to-month')
    back to its original column name ('Contract').
    """
    if encoded_name.startswith("num__"):
        return encoded_name[5:]
    if encoded_name.startswith("cat__"):
        rest = encoded_name[5:]
        for col in sorted(CATEGORICAL_COLUMNS, key=len, reverse=True):
            if rest.startswith(f"{col}_"):
                return col
        return rest
    return encoded_name


def get_feature_display_name(feature_name: str) -> str:
    """Return a clean human-readable label for a feature column."""
    return FEATURE_LABELS.get(feature_name, feature_name.replace("_", " ").title())


def prepare_training_data(df: pd.DataFrame) -> Tuple[pd.DataFrame, pd.Series, pd.DataFrame]:
    """Prepare cleaned feature matrix X, binary target y, and full cleaned DataFrame."""
    cleaned = clean_dataframe(df, is_training=True)
    if TARGET_COLUMN not in cleaned.columns:
        raise ValueError(
            "Training dataset must contain a 'Churn' column with Yes/No or 1/0 values."
        )
    X = cleaned[FEATURE_COLUMNS + ENGINEERED_NUMERIC_COLUMNS]
    y = cleaned[TARGET_COLUMN]
    return X, y, cleaned

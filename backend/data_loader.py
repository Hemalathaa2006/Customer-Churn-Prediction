"""
Dataset loading, validation, quality inspection, and customer querying.
"""

import io
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple
import pandas as pd

from preprocessing import REQUIRED_PREDICTION_COLUMNS, TARGET_COLUMN, clean_dataframe

PROJECT_ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = PROJECT_ROOT / "data"
DEMO_DATASET_PATH = DATA_DIR / "customer_churn.csv"
UPLOADED_DATASET_PATH = DATA_DIR / "uploaded_customers.csv"


class DatasetValidationError(ValueError):
    """Raised when an uploaded CSV file fails user-friendly validation checks."""


def parse_csv_bytes(file_bytes: bytes, filename: str = "dataset.csv") -> pd.DataFrame:
    """Safely parse raw CSV bytes into a Pandas DataFrame with helpful error messages."""
    if not filename.lower().endswith(".csv"):
        raise DatasetValidationError(
            "Unsupported file type. Please upload a valid .csv file."
        )

    if not file_bytes or len(file_bytes.strip()) == 0:
        raise DatasetValidationError(
            "The uploaded CSV file is empty. Please choose a file containing customer records."
        )

    try:
        text = file_bytes.decode("utf-8-sig")
    except UnicodeDecodeError:
        try:
            text = file_bytes.decode("latin-1")
        except Exception as exc:
            raise DatasetValidationError(
                "Could not read the CSV file encoding. Please save it as UTF-8 CSV and try again."
            ) from exc

    try:
        df = pd.read_csv(io.StringIO(text))
    except Exception as exc:
        raise DatasetValidationError(
            "The uploaded file is not a valid CSV format. Please check delimiters and headers."
        ) from exc

    df.columns = [str(c).strip() for c in df.columns]

    if df.empty or len(df) == 0:
        raise DatasetValidationError(
            "The CSV file contains headers but no customer rows. Please add customer data."
        )

    return df


def validate_dataset_columns(
    df: pd.DataFrame, require_target: bool = False
) -> None:
    """Ensure required columns exist and numeric fields contain valid values."""
    missing_cols = [col for col in REQUIRED_PREDICTION_COLUMNS if col not in df.columns]
    if missing_cols:
        cols_text = ", ".join(f'"{c}"' for c in missing_cols)
        raise DatasetValidationError(
            f"The uploaded dataset is missing the required {cols_text} column(s). "
            "Please check the dataset format and try again."
        )

    if require_target and TARGET_COLUMN not in df.columns:
        raise DatasetValidationError(
            'The uploaded dataset is missing the "Churn" target column (Yes/No) needed to train models. '
            "For datasets without Churn labels, use the Batch Prediction tab instead."
        )

    # Validate numeric fields aren't completely non-numeric text
    for num_col in ["tenure", "MonthlyCharges"]:
        coerced = pd.to_numeric(df[num_col], errors="coerce")
        if coerced.isna().all():
            raise DatasetValidationError(
                f'Column "{num_col}" must contain numeric values (e.g., 12, 65.50).'
            )


def compute_data_quality(raw_df: pd.DataFrame, is_demo: bool, dataset_name: str) -> Dict[str, Any]:
    """Compute human-friendly data quality summary for the Customers page."""
    df = raw_df.copy()
    df.columns = [str(c).strip() for c in df.columns]

    # Treat blank strings (such as TotalCharges=" ") as missing
    df_normalized = df.replace(r"^\s*$", pd.NA, regex=True)

    missing_by_col: Dict[str, int] = {}
    for col in df_normalized.columns:
        miss = int(df_normalized[col].isna().sum())
        if miss > 0:
            missing_by_col[col] = miss

    # Detect numeric vs categorical columns accurately
    numeric_cols: List[str] = []
    categorical_cols: List[str] = []
    for col in df_normalized.columns:
        if col == "customerID":
            categorical_cols.append(col)
            continue
        if pd.api.types.is_numeric_dtype(df_normalized[col]):
            numeric_cols.append(col)
        else:
            # Check if object column is actually numeric (like TotalCharges)
            non_null = df_normalized[col].dropna()
            if len(non_null) > 0 and pd.to_numeric(non_null, errors="coerce").notna().mean() > 0.9:
                numeric_cols.append(col)
            else:
                categorical_cols.append(col)

    preview_df = df.head(5).fillna("")
    return {
        "dataset_name": dataset_name,
        "is_demo": is_demo,
        "row_count": int(len(df)),
        "column_count": int(len(df.columns)),
        "columns_with_missing": len(missing_by_col),
        "total_missing_values": int(sum(missing_by_col.values())),
        "missing_by_column": missing_by_col,
        "numeric_columns": numeric_cols,
        "categorical_columns": categorical_cols,
        "preview": preview_df.to_dict(orient="records"),
    }


def load_demo_dataframe() -> pd.DataFrame:
    """Load the bundled sample customer churn dataset."""
    if not DEMO_DATASET_PATH.exists():
        raise FileNotFoundError(
            f"Demo dataset not found at {DEMO_DATASET_PATH}. Please restore data/customer_churn.csv."
        )
    return pd.read_csv(DEMO_DATASET_PATH)


def save_uploaded_dataframe(df: pd.DataFrame) -> None:
    """Persist the user's uploaded dataset cleanly inside data/."""
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    df.to_csv(UPLOADED_DATASET_PATH, index=False)


def remove_uploaded_dataframe() -> None:
    """Clear uploaded dataset when reverting back to Demo Mode."""
    if UPLOADED_DATASET_PATH.exists():
        UPLOADED_DATASET_PATH.unlink()


def filter_and_paginate_customers(
    scored_df: pd.DataFrame,
    search: str = "",
    risk_level: str = "ALL",
    contract: str = "ALL",
    churn_status: str = "ALL",
    internet_service: str = "ALL",
    sort_by: str = "churn_probability",
    sort_order: str = "desc",
    page: int = 1,
    page_size: int = 15,
) -> Dict[str, Any]:
    """Filter, sort, and paginate customer rows for the Customers table."""
    filtered = scored_df.copy()

    if search and search.strip():
        q = search.strip().lower()
        mask = (
            filtered["customerID"].astype(str).str.lower().str.contains(q, na=False)
            | filtered["Contract"].astype(str).str.lower().str.contains(q, na=False)
            | filtered["InternetService"].astype(str).str.lower().str.contains(q, na=False)
            | filtered["PaymentMethod"].astype(str).str.lower().str.contains(q, na=False)
        )
        filtered = filtered[mask]

    if risk_level and risk_level.upper() != "ALL":
        filtered = filtered[filtered["risk_level"].str.upper() == risk_level.upper()]

    if contract and contract.upper() != "ALL":
        filtered = filtered[filtered["Contract"].str.lower() == contract.lower()]

    if internet_service and internet_service.upper() != "ALL":
        filtered = filtered[filtered["InternetService"].str.lower() == internet_service.lower()]

    if churn_status and churn_status.upper() != "ALL":
        if churn_status.lower() in ["yes", "churned", "1"]:
            filtered = filtered[filtered["Churn"].astype(str).str.lower().isin(["yes", "1"])]
        elif churn_status.lower() in ["no", "retained", "0"]:
            filtered = filtered[filtered["Churn"].astype(str).str.lower().isin(["no", "0"])]

    allowed_sort_cols = {
        "customerID",
        "tenure",
        "Contract",
        "MonthlyCharges",
        "TotalCharges",
        "churn_probability",
        "risk_level",
    }
    if sort_by not in allowed_sort_cols:
        sort_by = "churn_probability"

    ascending = sort_order.lower() == "asc"
    filtered = filtered.sort_values(by=sort_by, ascending=ascending, kind="mergesort")

    total = int(len(filtered))
    total_pages = max(1, (total + page_size - 1) // page_size)
    safe_page = max(1, min(page, total_pages))
    start = (safe_page - 1) * page_size
    end = start + page_size

    page_df = filtered.iloc[start:end].copy()
    records = []
    for _, row in page_df.iterrows():
        records.append(format_customer_record(row))

    return {
        "items": records,
        "total": total,
        "page": safe_page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def format_customer_record(row: pd.Series) -> Dict[str, Any]:
    """Convert a pandas row into a clean JSON-serializable customer dictionary."""
    churn_raw = row.get("Churn", "No")
    churn_label = "Yes" if str(churn_raw).strip().lower() in ["yes", "1", "true"] else "No"
    return {
        "customerID": str(row.get("customerID", "")),
        "gender": str(row.get("gender", "Female")),
        "SeniorCitizen": int(row.get("SeniorCitizen", 0)),
        "Partner": str(row.get("Partner", "No")),
        "Dependents": str(row.get("Dependents", "No")),
        "tenure": int(round(float(row.get("tenure", 0)))),
        "PhoneService": str(row.get("PhoneService", "Yes")),
        "MultipleLines": str(row.get("MultipleLines", "No")),
        "InternetService": str(row.get("InternetService", "Fiber optic")),
        "OnlineSecurity": str(row.get("OnlineSecurity", "No")),
        "OnlineBackup": str(row.get("OnlineBackup", "No")),
        "DeviceProtection": str(row.get("DeviceProtection", "No")),
        "TechSupport": str(row.get("TechSupport", "No")),
        "StreamingTV": str(row.get("StreamingTV", "No")),
        "StreamingMovies": str(row.get("StreamingMovies", "No")),
        "Contract": str(row.get("Contract", "Month-to-month")),
        "PaperlessBilling": str(row.get("PaperlessBilling", "Yes")),
        "PaymentMethod": str(row.get("PaymentMethod", "Electronic check")),
        "MonthlyCharges": round(float(row.get("MonthlyCharges", 0.0)), 2),
        "TotalCharges": round(float(row.get("TotalCharges", 0.0)), 2),
        "Churn": churn_label,
        "churn_probability": round(float(row.get("churn_probability", 0.0)), 4),
        "risk_level": str(row.get("risk_level", "LOW")),
        "top_reason": str(row.get("top_reason", "")),
    }


def get_clean_scored_base(raw_df: pd.DataFrame) -> pd.DataFrame:
    """Clean raw data while preserving original Yes/No Churn label for display."""
    cleaned = clean_dataframe(raw_df, is_training=False)
    if TARGET_COLUMN in raw_df.columns:
        cleaned[TARGET_COLUMN] = (
            raw_df[TARGET_COLUMN]
            .astype(str)
            .str.strip()
            .str.lower()
            .isin(["yes", "1", "true", "churn"])
            .map({True: "Yes", False: "No"})
        )
    else:
        cleaned[TARGET_COLUMN] = "No"
    return cleaned

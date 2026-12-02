"""
Automated backend & ML pipeline test suite.
Covers data validation, ML training/evaluation, single & batch predictions,
SHAP explainability, analytics, insights, and CSV/PDF report exports.
"""

import sys
from pathlib import Path

import pandas as pd
import pytest
from fastapi import HTTPException

BACKEND_DIR = Path(__file__).resolve().parent.parent / "backend"
sys.path.insert(0, str(BACKEND_DIR))

from data_loader import DatasetValidationError, parse_csv_bytes, validate_dataset_columns  # noqa: E402
import main  # noqa: E402
from prediction import predict_batch_customers  # noqa: E402


@pytest.fixture(scope="module", autouse=True)
def init_app_state():
    main._initialize_demo_and_models(force_retrain=False)


def test_health_and_demo_dashboard():
    health = main.health_check()
    assert health["status"] == "ok"
    assert health["customers_loaded"] == 7043

    dash = main.get_dashboard()
    assert dash["kpis"]["total_customers"] == 7043
    assert len(dash["churn_by_contract"]) == 3
    assert len(dash["recent_high_risk"]) > 0


def test_customers_filter_and_detail():
    res = main.list_customers(
        search="",
        risk_level="HIGH",
        contract="ALL",
        churn_status="ALL",
        internet_service="ALL",
        sort_by="churn_probability",
        sort_order="desc",
        page=1,
        page_size=5,
    )
    assert len(res["items"]) <= 5
    assert all(c["risk_level"] == "HIGH" for c in res["items"])

    first_id = res["items"][0]["customerID"]
    detail = main.get_customer_detail(first_id)
    assert detail["customer"]["customerID"] == first_id
    assert len(detail["prediction"]["recommendations"]) > 0

    with pytest.raises(HTTPException) as exc_info:
        main.get_customer_detail("NON_EXISTENT_ID_999")
    assert exc_info.value.status_code == 404


def test_single_and_batch_prediction():
    req = main.PredictCustomerRequest(
        tenure=2,
        Contract="Month-to-month",
        InternetService="Fiber optic",
        TechSupport="No",
        OnlineSecurity="No",
        PaymentMethod="Electronic check",
        MonthlyCharges=95.0,
        TotalCharges=190.0,
    )
    p_data = main.predict_single(req)
    assert p_data["risk_level"] in ("HIGH", "MEDIUM", "LOW")
    assert 0 <= p_data["churn_percentage"] <= 100
    assert len(p_data["factors"]) > 0

    batch_df = pd.DataFrame(
        [
            {
                "customerID": "B-1",
                "tenure": 2,
                "Contract": "Month-to-month",
                "MonthlyCharges": 92.5,
                "InternetService": "Fiber optic",
                "PaymentMethod": "Electronic check",
            },
            {
                "customerID": "B-2",
                "tenure": 60,
                "Contract": "Two year",
                "MonthlyCharges": 45.0,
                "InternetService": "DSL",
                "PaymentMethod": "Bank transfer (automatic)",
            },
        ]
    )
    b_data = predict_batch_customers(batch_df)
    assert b_data["total_customers"] == 2
    assert len(b_data["results"]) == 2


def test_friendly_csv_validation_errors():
    bad_csv = (
        b"customerID,Contract,MonthlyCharges,InternetService,PaymentMethod\n"
        b"1,Month-to-month,70,DSL,Mailed check\n"
    )
    df = parse_csv_bytes(bad_csv, "bad.csv")
    with pytest.raises(DatasetValidationError) as exc_info:
        validate_dataset_columns(df, require_target=False)
    assert "tenure" in str(exc_info.value)

    with pytest.raises(DatasetValidationError) as empty_exc:
        parse_csv_bytes(b"", "empty.csv")
    assert "empty" in str(empty_exc.value).lower()


def test_models_explainability_insights_and_reports():
    models = main.get_model_performance()
    assert len(models["comparison"]) == 3

    exp = main.get_explainability(customer_id=None)
    assert len(exp["global_importance"]) > 0
    assert len(exp["customer_explanation"]["factors"]) > 0

    insights = main.get_insights()
    assert len(insights["insights"]) >= 4

    explorer = main.explore_data(
        column="Contract",
        contract_filter="ALL",
        risk_filter="ALL",
        internet_filter="ALL",
    )
    assert explorer["total_matching"] == 7043

    analytics = main.get_analytics(contract_filter="ALL", internet_filter="ALL")
    assert analytics["summary"]["matching_customers"] == 7043

    csv_resp = main.download_high_risk_csv()
    assert csv_resp.media_type == "text/csv"

    pdf_resp = main.download_pdf_report()
    assert pdf_resp.media_type == "application/pdf"
    pdf_bytes = main.build_pdf_bytes()
    assert pdf_bytes[:4] == b"%PDF"

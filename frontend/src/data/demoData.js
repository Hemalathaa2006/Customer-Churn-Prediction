/**
 * Sample fallback data and beginner-friendly form options so the UI
 * stays responsive and informative even before backend data arrives.
 */

export const FORM_OPTIONS = {
  gender: ['Female', 'Male'],
  yesNo: ['No', 'Yes'],
  multipleLines: ['No', 'Yes', 'No phone service'],
  internetService: ['Fiber optic', 'DSL', 'No'],
  internetAddon: ['No', 'Yes', 'No internet service'],
  contract: ['Month-to-month', 'One year', 'Two year'],
  paymentMethod: [
    'Electronic check',
    'Mailed check',
    'Bank transfer (automatic)',
    'Credit card (automatic)',
  ],
};

export const DEFAULT_PREDICTION_FORM = {
  customerID: 'NEW-1042',
  gender: 'Female',
  SeniorCitizen: 0,
  Partner: 'No',
  Dependents: 'No',
  tenure: 4,
  PhoneService: 'Yes',
  MultipleLines: 'No',
  InternetService: 'Fiber optic',
  OnlineSecurity: 'No',
  OnlineBackup: 'No',
  DeviceProtection: 'No',
  TechSupport: 'No',
  StreamingTV: 'Yes',
  StreamingMovies: 'Yes',
  Contract: 'Month-to-month',
  PaperlessBilling: 'Yes',
  PaymentMethod: 'Electronic check',
  MonthlyCharges: 89.5,
  TotalCharges: 358.0,
};

export const SAMPLE_PRESETS = [
  {
    label: 'High Risk Example',
    data: {
      ...DEFAULT_PREDICTION_FORM,
      customerID: 'DEMO-HIGH',
      tenure: 3,
      Contract: 'Month-to-month',
      InternetService: 'Fiber optic',
      TechSupport: 'No',
      OnlineSecurity: 'No',
      PaymentMethod: 'Electronic check',
      MonthlyCharges: 94.2,
      TotalCharges: 282.6,
    },
  },
  {
    label: 'Low Risk Example',
    data: {
      ...DEFAULT_PREDICTION_FORM,
      customerID: 'DEMO-LOW',
      Partner: 'Yes',
      Dependents: 'Yes',
      tenure: 54,
      Contract: 'Two year',
      InternetService: 'DSL',
      OnlineSecurity: 'Yes',
      OnlineBackup: 'Yes',
      TechSupport: 'Yes',
      StreamingTV: 'No',
      StreamingMovies: 'No',
      PaymentMethod: 'Bank transfer (automatic)',
      MonthlyCharges: 58.0,
      TotalCharges: 3132.0,
    },
  },
];

export const EXPLORER_COLUMNS = [
  { value: 'Contract', label: 'Contract Type' },
  { value: 'tenure', label: 'Customer Tenure' },
  { value: 'MonthlyCharges', label: 'Monthly Charges Tier' },
  { value: 'InternetService', label: 'Internet Service' },
  { value: 'PaymentMethod', label: 'Payment Method' },
  { value: 'TechSupport', label: 'Tech Support' },
  { value: 'OnlineSecurity', label: 'Online Security' },
  { value: 'PaperlessBilling', label: 'Paperless Billing' },
  { value: 'SeniorCitizen', label: 'Senior Citizen' },
];

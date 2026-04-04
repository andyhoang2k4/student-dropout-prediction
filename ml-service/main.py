"""
Student Dropout Prediction - FastAPI ML Service
Endpoints:
  POST /predict        - Single student prediction
  POST /batch-predict  - Batch predictions
  POST /train          - Retrain model
  GET  /model/metrics  - Model performance
  GET  /health         - Health check
"""
import os
import json
from typing import Optional, List, Dict, Any
from contextlib import asynccontextmanager

import numpy as np
import joblib
import shap
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

# ─── Paths ──────────────────────────────────────────────────────────────────
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_DIR = os.path.join(BASE_DIR, 'models')
os.makedirs(MODEL_DIR, exist_ok=True)

FEATURE_COLS = [
    'gpa', 'gpa_semester1', 'gpa_semester2',
    'total_credits_earned', 'total_credits_required', 'credit_completion_rate',
    'failed_subjects', 'retake_subjects', 'absent_sessions', 'warning_count',
    'has_scholarship', 'tuition_debt', 'tuition_debt_amount',
    'is_policy_student', 'is_poverty_household',
    'gender', 'residence_type', 'enrollment_year', 'current_semester'
]

# ─── Global model state ──────────────────────────────────────────────────────
class ModelState:
    model = None
    explainer = None
    metrics: Dict = {}
    is_loaded: bool = False

state = ModelState()


def load_model():
    model_path = os.path.join(MODEL_DIR, 'xgboost_model.pkl')
    explainer_path = os.path.join(MODEL_DIR, 'shap_explainer.pkl')
    metrics_path = os.path.join(MODEL_DIR, 'metrics.json')

    if not os.path.exists(model_path):
        print("⚠️  No model found. Training with synthetic data...")
        from scripts.train import train
        train()

    state.model = joblib.load(model_path)
    state.explainer = joblib.load(explainer_path)

    if os.path.exists(metrics_path):
        with open(metrics_path) as f:
            state.metrics = json.load(f)

    state.is_loaded = True
    print(f"✅ Model loaded. AUC-ROC: {state.metrics.get('auc_roc', 'N/A')}")


@asynccontextmanager
async def lifespan(app: FastAPI):
    load_model()
    yield
    print("🔴 ML Service shutting down")


# ─── App ─────────────────────────────────────────────────────────────────────
app = FastAPI(
    title="Student Dropout Prediction ML Service",
    description="XGBoost model serving API for dropout risk prediction",
    version="1.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# ─── Schemas ─────────────────────────────────────────────────────────────────
class StudentFeatures(BaseModel):
    gpa: float = Field(0.0, ge=0, le=4)
    gpa_semester1: float = Field(0.0, ge=0, le=10)
    gpa_semester2: float = Field(0.0, ge=0, le=10)
    total_credits_earned: float = 0
    total_credits_required: float = 120
    credit_completion_rate: float = Field(0.0, ge=0, le=1)
    failed_subjects: float = 0
    retake_subjects: float = 0
    absent_sessions: float = 0
    warning_count: float = Field(0, ge=0, le=3)
    has_scholarship: float = 0  # 0 or 1
    tuition_debt: float = 0     # 0 or 1
    tuition_debt_amount: float = 0
    is_policy_student: float = 0
    is_poverty_household: float = 0
    gender: float = 0           # 0=male, 1=female
    residence_type: float = 0   # 0=urban, 1=rural, 2=remote
    enrollment_year: float = 2022
    current_semester: float = 1


class PredictRequest(BaseModel):
    features: StudentFeatures


class FeatureImportance(BaseModel):
    feature: str
    value: float
    importance: float


class PredictResponse(BaseModel):
    probability: float
    prediction: bool
    risk_level: str
    feature_importances: List[FeatureImportance]
    model_version: str


class BatchPredictRequest(BaseModel):
    items: List[Dict[str, Any]]  # list of {student_id, features}


# ─── Helpers ─────────────────────────────────────────────────────────────────
def get_risk_level(probability: float) -> str:
    if probability >= 0.75:
        return 'critical'
    elif probability >= 0.50:
        return 'high'
    elif probability >= 0.25:
        return 'medium'
    return 'low'


def predict_single(features: Dict) -> Dict:
    X = np.array([[features.get(col, 0) for col in FEATURE_COLS]])

    probability = float(state.model.predict_proba(X)[0][1])
    prediction = probability >= 0.5

    # SHAP feature importances
    shap_values = state.explainer.shap_values(X)
    if isinstance(shap_values, list):
        shap_vals = shap_values[1][0]  # For binary classification
    else:
        shap_vals = shap_values[0]

    importances = sorted(
        [
            FeatureImportance(
                feature=col,
                value=float(X[0][i]),
                importance=float(shap_vals[i])
            )
            for i, col in enumerate(FEATURE_COLS)
        ],
        key=lambda x: abs(x.importance),
        reverse=True
    )

    return {
        'probability': probability,
        'prediction': prediction,
        'risk_level': get_risk_level(probability),
        'feature_importances': [imp.model_dump() for imp in importances],
        'model_version': state.metrics.get('model_version', 'xgboost_v1')
    }


# ─── Routes ──────────────────────────────────────────────────────────────────
@app.get('/health')
def health():
    return {
        'status': 'ok',
        'model_loaded': state.is_loaded,
        'model_version': state.metrics.get('model_version', 'N/A'),
        'auc_roc': state.metrics.get('auc_roc', 'N/A')
    }


@app.post('/predict', response_model=PredictResponse)
def predict(request: PredictRequest):
    if not state.is_loaded:
        raise HTTPException(503, 'Model not loaded')
    try:
        result = predict_single(request.features.model_dump())
        return result
    except Exception as e:
        raise HTTPException(500, f'Prediction failed: {str(e)}')


@app.post('/batch-predict')
def batch_predict(request: BatchPredictRequest):
    if not state.is_loaded:
        raise HTTPException(503, 'Model not loaded')

    results = []
    for item in request.items:
        try:
            pred = predict_single(item.get('features', {}))
            results.append({'student_id': item.get('student_id'), 'success': True, **pred})
        except Exception as e:
            results.append({'student_id': item.get('student_id'), 'success': False, 'error': str(e)})

    total = len(results)
    successful = [r for r in results if r.get('success')]
    risk_dist = {}
    for r in successful:
        rl = r.get('risk_level', 'unknown')
        risk_dist[rl] = risk_dist.get(rl, 0) + 1

    return {
        'results': results,
        'summary': {
            'total': total,
            'successful': len(successful),
            'failed': total - len(successful),
            'risk_distribution': risk_dist,
            'avg_probability': sum(r['probability'] for r in successful) / len(successful) if successful else 0
        }
    }


@app.post('/train')
def retrain():
    """Retrain model with latest data"""
    try:
        from scripts.train import train
        metrics = train()
        load_model()
        return {'status': 'success', 'metrics': metrics}
    except Exception as e:
        raise HTTPException(500, f'Training failed: {str(e)}')


@app.get('/model/metrics')
def get_metrics():
    if not state.metrics:
        raise HTTPException(404, 'No metrics available. Train the model first.')
    return state.metrics


@app.get('/model/feature-importance')
def feature_importance():
    if not state.is_loaded:
        raise HTTPException(503, 'Model not loaded')

    importances = state.model.feature_importances_
    return {
        'features': sorted(
            [{'feature': col, 'importance': float(imp)} for col, imp in zip(FEATURE_COLS, importances)],
            key=lambda x: x['importance'],
            reverse=True
        )
    }


if __name__ == '__main__':
    import uvicorn
    uvicorn.run(app, host='0.0.0.0', port=8000, reload=False)

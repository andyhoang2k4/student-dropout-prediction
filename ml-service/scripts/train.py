"""
Student Dropout Prediction - Training Script
Dataset: UCI Student Dropout Dataset (adapted)
Features: Academic, financial, demographic indicators
"""
import os
import json
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.preprocessing import StandardScaler, LabelEncoder
from sklearn.metrics import (
    accuracy_score, f1_score, roc_auc_score,
    confusion_matrix, classification_report
)
from sklearn.ensemble import GradientBoostingClassifier
import xgboost as xgb
import shap
import joblib

MODEL_DIR = os.path.join(os.path.dirname(__file__), '..', 'models')
os.makedirs(MODEL_DIR, exist_ok=True)

# ─── Feature columns (must match PredictionService.buildFeatures) ────────────
FEATURE_COLS = [
    'gpa',
    'gpa_semester1',
    'gpa_semester2',
    'total_credits_earned',
    'total_credits_required',
    'credit_completion_rate',
    'failed_subjects',
    'retake_subjects',
    'absent_sessions',
    'warning_count',
    'has_scholarship',
    'tuition_debt',
    'tuition_debt_amount',
    'is_policy_student',
    'is_poverty_household',
    'gender',
    'residence_type',
    'enrollment_year',
    'current_semester'
]


def generate_synthetic_dataset(n_samples: int = 2000) -> pd.DataFrame:
    """
    Generate synthetic dataset mimicking Vietnamese university student data.
    In production, replace with real data from your MongoDB.
    """
    np.random.seed(42)
    
    rows = []
    for _ in range(n_samples):
        # Determine if student will dropout (20% base rate)
        is_high_risk = np.random.random() < 0.3
        dropout = 0
        
        # Academic features
        if is_high_risk:
            gpa = max(0, np.random.normal(1.5, 0.6))
            gpa1 = max(0, min(10, np.random.normal(4.0, 2.0)))
            gpa2 = max(0, min(10, np.random.normal(3.5, 2.0)))
            failed = max(0, int(np.random.exponential(3)))
            retake = max(0, int(np.random.exponential(2)))
            absent = max(0, int(np.random.exponential(12)))
            warning = min(3, np.random.choice([0, 1, 2, 3], p=[0.2, 0.3, 0.3, 0.2]))
            tuition_debt = np.random.random() < 0.6
            tuition_debt_amount = np.random.uniform(5_000_000, 30_000_000) if tuition_debt else 0
            has_scholarship = np.random.random() < 0.1
            is_poverty = np.random.random() < 0.4
            dropout = 1 if np.random.random() < 0.65 else 0
        else:
            gpa = min(4, max(2.0, np.random.normal(2.8, 0.5)))
            gpa1 = max(0, min(10, np.random.normal(6.5, 1.5)))
            gpa2 = max(0, min(10, np.random.normal(6.8, 1.5)))
            failed = max(0, int(np.random.exponential(0.5)))
            retake = max(0, int(np.random.exponential(0.3)))
            absent = max(0, int(np.random.exponential(3)))
            warning = min(3, np.random.choice([0, 1, 2, 3], p=[0.75, 0.18, 0.05, 0.02]))
            tuition_debt = np.random.random() < 0.15
            tuition_debt_amount = np.random.uniform(0, 5_000_000) if tuition_debt else 0
            has_scholarship = np.random.random() < 0.35
            is_poverty = np.random.random() < 0.1
            dropout = 1 if np.random.random() < 0.08 else 0

        credits_required = np.random.choice([120, 130, 140, 150])
        semester = np.random.randint(1, 9)
        
        if is_high_risk:
            credits_earned = max(0, int(credits_required * semester / 8 * np.random.uniform(0.4, 0.8)))
        else:
            credits_earned = max(0, int(credits_required * semester / 8 * np.random.uniform(0.75, 1.0)))
        
        rows.append({
            'gpa': round(min(4, gpa), 2),
            'gpa_semester1': round(gpa1, 2),
            'gpa_semester2': round(gpa2, 2),
            'total_credits_earned': credits_earned,
            'total_credits_required': credits_required,
            'credit_completion_rate': round(credits_earned / credits_required, 3),
            'failed_subjects': failed,
            'retake_subjects': retake,
            'absent_sessions': absent,
            'warning_count': warning,
            'has_scholarship': int(has_scholarship),
            'tuition_debt': int(tuition_debt),
            'tuition_debt_amount': round(tuition_debt_amount, 0),
            'is_policy_student': int(np.random.random() < 0.2),
            'is_poverty_household': int(is_poverty),
            'gender': np.random.choice([0, 1]),
            'residence_type': np.random.choice([0, 1, 2], p=[0.5, 0.35, 0.15]),
            'enrollment_year': np.random.randint(2019, 2024),
            'current_semester': semester,
            'dropout': dropout
        })
    
    return pd.DataFrame(rows)


def train():
    print("📊 Loading/generating dataset...")
    
    # Try loading real CSV first
    data_path = os.path.join(os.path.dirname(__file__), '..', 'data', 'students.csv')
    if os.path.exists(data_path):
        df = pd.read_csv(data_path)
        print(f"  Loaded real dataset: {len(df)} samples")
    else:
        df = generate_synthetic_dataset(3000)
        print(f"  Generated synthetic dataset: {len(df)} samples")
        os.makedirs(os.path.join(os.path.dirname(__file__), '..', 'data'), exist_ok=True)
        df.to_csv(data_path, index=False)
    
    print(f"  Dropout rate: {df['dropout'].mean():.1%}")
    
    X = df[FEATURE_COLS]
    y = df['dropout']
    
    # Train/test split
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)
    print(f"\n📋 Train: {len(X_train)}, Test: {len(X_test)}")
    
    # ── XGBoost Model ──────────────────────────────────────────────
    print("\n🤖 Training XGBoost model...")
    model = xgb.XGBClassifier(
        n_estimators=200,
        max_depth=6,
        learning_rate=0.05,
        subsample=0.8,
        colsample_bytree=0.8,
        scale_pos_weight=(y_train == 0).sum() / (y_train == 1).sum(),  # Handle imbalance
        use_label_encoder=False,
        eval_metric='logloss',
        random_state=42
    )
    model.fit(X_train, y_train, eval_set=[(X_test, y_test)], verbose=50)
    
    # ── Evaluation ──────────────────────────────────────────────────
    y_pred = model.predict(X_test)
    y_prob = model.predict_proba(X_test)[:, 1]
    
    accuracy = accuracy_score(y_test, y_pred)
    f1 = f1_score(y_test, y_pred)
    auc = roc_auc_score(y_test, y_prob)
    
    print(f"\n📊 Evaluation Results:")
    print(f"  Accuracy : {accuracy:.4f}")
    print(f"  F1-Score : {f1:.4f}")
    print(f"  AUC-ROC  : {auc:.4f}")
    print(f"\n{classification_report(y_test, y_pred, target_names=['Not Dropout', 'Dropout'])}")
    
    # ── SHAP explainer ──────────────────────────────────────────────
    print("\n🔍 Computing SHAP values...")
    explainer = shap.TreeExplainer(model)
    
    # ── Save model and metadata ──────────────────────────────────────
    model_path = os.path.join(MODEL_DIR, 'xgboost_model.pkl')
    explainer_path = os.path.join(MODEL_DIR, 'shap_explainer.pkl')
    
    joblib.dump(model, model_path)
    joblib.dump(explainer, explainer_path)
    
    metrics = {
        'accuracy': float(accuracy),
        'f1_score': float(f1),
        'auc_roc': float(auc),
        'feature_columns': FEATURE_COLS,
        'n_train': len(X_train),
        'n_test': len(X_test),
        'dropout_rate': float(y.mean()),
        'model_version': 'xgboost_v1'
    }
    
    with open(os.path.join(MODEL_DIR, 'metrics.json'), 'w') as f:
        json.dump(metrics, f, indent=2)
    
    print(f"\n✅ Model saved to: {model_path}")
    print(f"   Metrics: {model_path.replace('.pkl', '_metrics.json')}")
    return metrics


if __name__ == '__main__':
    train()

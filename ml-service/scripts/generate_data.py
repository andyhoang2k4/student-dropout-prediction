"""
Generate 15,000 synthetic Vietnamese university student records for dropout prediction training.

Patterns modelled:
  - 7 student archetypes (with realistic co-correlations between features)
  - Dropout rate ~22% (realistic for VN universities)
  - Noise injection for generalization
  - Temporal drift: later semesters → higher risk visibility
"""

import os
import json
import numpy as np
import pandas as pd
from pathlib import Path

SEED = 2024
RNG  = np.random.default_rng(SEED)

OUTPUT_PATH = Path(__file__).parent.parent / "data" / "students.csv"
OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)

N_SAMPLES = 15_000

# ─── Archetype definitions ────────────────────────────────────────────────────
# Each archetype: (weight, p_dropout, gpa_mean, gpa_std, …)
ARCHETYPES = [
    # name, weight, p_dropout
    # Academic features are sampled inside generate_student()
    {
        "name": "excellent",         # Xuất sắc
        "weight": 0.15,
        "p_dropout": 0.02,
        "gpa_mean": 3.6, "gpa_std": 0.25,
        "gpa1_mean": 8.5, "gpa1_std": 0.8,
        "warning_probs": [0.98, 0.02, 0.00, 0.00],
        "failed_lam": 0.05,
        "retake_lam": 0.05,
        "absent_lam": 1.5,
        "p_scholarship": 0.65,
        "p_debt": 0.05,
        "debt_low": 0, "debt_high": 2_000_000,
        "p_poverty": 0.04,
        "credit_ratio_low": 0.90, "credit_ratio_high": 1.05,
    },
    {
        "name": "good",              # Khá
        "weight": 0.25,
        "p_dropout": 0.06,
        "gpa_mean": 2.9, "gpa_std": 0.35,
        "gpa1_mean": 7.0, "gpa1_std": 1.0,
        "warning_probs": [0.82, 0.14, 0.03, 0.01],
        "failed_lam": 0.3,
        "retake_lam": 0.2,
        "absent_lam": 3.0,
        "p_scholarship": 0.30,
        "p_debt": 0.12,
        "debt_low": 0, "debt_high": 5_000_000,
        "p_poverty": 0.08,
        "credit_ratio_low": 0.80, "credit_ratio_high": 1.0,
    },
    {
        "name": "average",           # Trung bình
        "weight": 0.25,
        "p_dropout": 0.15,
        "gpa_mean": 2.3, "gpa_std": 0.35,
        "gpa1_mean": 5.8, "gpa1_std": 1.2,
        "warning_probs": [0.60, 0.25, 0.12, 0.03],
        "failed_lam": 1.2,
        "retake_lam": 0.8,
        "absent_lam": 6.0,
        "p_scholarship": 0.12,
        "p_debt": 0.25,
        "debt_low": 1_000_000, "debt_high": 10_000_000,
        "p_poverty": 0.15,
        "credit_ratio_low": 0.65, "credit_ratio_high": 0.90,
    },
    {
        "name": "at_risk_academic",  # Học lực yếu
        "weight": 0.15,
        "p_dropout": 0.42,
        "gpa_mean": 1.6, "gpa_std": 0.45,
        "gpa1_mean": 4.0, "gpa1_std": 1.5,
        "warning_probs": [0.20, 0.30, 0.35, 0.15],
        "failed_lam": 3.0,
        "retake_lam": 2.0,
        "absent_lam": 12.0,
        "p_scholarship": 0.04,
        "p_debt": 0.45,
        "debt_low": 5_000_000, "debt_high": 20_000_000,
        "p_poverty": 0.20,
        "credit_ratio_low": 0.40, "credit_ratio_high": 0.70,
    },
    {
        "name": "financial_hardship",# Khó khăn tài chính (nhưng học được)
        "weight": 0.10,
        "p_dropout": 0.30,
        "gpa_mean": 2.4, "gpa_std": 0.50,
        "gpa1_mean": 6.0, "gpa1_std": 1.3,
        "warning_probs": [0.55, 0.25, 0.15, 0.05],
        "failed_lam": 1.5,
        "retake_lam": 1.0,
        "absent_lam": 8.0,
        "p_scholarship": 0.20,
        "p_debt": 0.85,
        "debt_low": 10_000_000, "debt_high": 35_000_000,
        "p_poverty": 0.55,
        "credit_ratio_low": 0.60, "credit_ratio_high": 0.88,
    },
    {
        "name": "chronic_absent",    # Vắng nhiều
        "weight": 0.05,
        "p_dropout": 0.55,
        "gpa_mean": 1.8, "gpa_std": 0.60,
        "gpa1_mean": 4.5, "gpa1_std": 2.0,
        "warning_probs": [0.15, 0.25, 0.35, 0.25],
        "failed_lam": 4.0,
        "retake_lam": 2.5,
        "absent_lam": 25.0,
        "p_scholarship": 0.03,
        "p_debt": 0.50,
        "debt_low": 3_000_000, "debt_high": 20_000_000,
        "p_poverty": 0.25,
        "credit_ratio_low": 0.30, "credit_ratio_high": 0.65,
    },
    {
        "name": "critical",          # Nguy cơ rất cao
        "weight": 0.05,
        "p_dropout": 0.82,
        "gpa_mean": 1.1, "gpa_std": 0.45,
        "gpa1_mean": 2.5, "gpa1_std": 1.5,
        "warning_probs": [0.05, 0.10, 0.30, 0.55],
        "failed_lam": 6.0,
        "retake_lam": 4.0,
        "absent_lam": 30.0,
        "p_scholarship": 0.01,
        "p_debt": 0.75,
        "debt_low": 15_000_000, "debt_high": 40_000_000,
        "p_poverty": 0.40,
        "credit_ratio_low": 0.15, "credit_ratio_high": 0.50,
    },
]

ARCHETYPE_WEIGHTS = [a["weight"] for a in ARCHETYPES]


def sample_archetype() -> dict:
    idx = RNG.choice(len(ARCHETYPES), p=ARCHETYPE_WEIGHTS)
    return ARCHETYPES[idx]


def clamp(val, lo, hi):
    return max(lo, min(hi, val))


def generate_student(archetype: dict, enrollment_year: int) -> dict:
    a = archetype
    current_year = 2025

    # Semester (1-8) — biased by enrollment year
    semesters_possible = (current_year - enrollment_year) * 2
    max_sem = clamp(semesters_possible, 1, 8)
    semester = int(RNG.integers(1, max_sem + 1))

    # GPA (0–4 scale)
    gpa = clamp(RNG.normal(a["gpa_mean"], a["gpa_std"]), 0.0, 4.0)

    # GPA semester 1 & 2 (10-point scale, Vietnamese standard)
    gpa1 = clamp(RNG.normal(a["gpa1_mean"], a["gpa1_std"]), 0.0, 10.0)
    # gpa2 slightly correlated with gpa1 but with some movement
    gpa2_delta = RNG.normal(0, 0.8)
    gpa2 = clamp(gpa1 + gpa2_delta, 0.0, 10.0)

    # Credits
    credits_required = int(RNG.choice([120, 130, 140, 150]))
    ratio = RNG.uniform(a["credit_ratio_low"], a["credit_ratio_high"])
    expected_at_sem = credits_required * (semester / 8)
    credits_earned = clamp(int(expected_at_sem * ratio), 0, credits_required)
    completion_rate = round(credits_earned / credits_required, 4)

    # Failed & retake subjects
    failed = clamp(int(RNG.exponential(a["failed_lam"])), 0, 20)
    retake = clamp(int(RNG.exponential(a["retake_lam"])), 0, failed + 2)
    absent  = clamp(int(RNG.exponential(a["absent_lam"])), 0, 100)
    warning = int(RNG.choice([0, 1, 2, 3], p=a["warning_probs"]))

    # Financial
    has_scholarship = int(RNG.random() < a["p_scholarship"])
    tuition_debt    = int(RNG.random() < a["p_debt"])
    # Scholarship reduces debt probability
    if has_scholarship and tuition_debt:
        tuition_debt = int(RNG.random() < 0.3)
    debt_amount = (
        round(RNG.uniform(a["debt_low"], a["debt_high"]))
        if tuition_debt else 0.0
    )

    is_policy   = int(RNG.random() < 0.18)   # ~18% policy students (VN average)
    is_poverty  = int(RNG.random() < a["p_poverty"])

    # Demographics
    gender = int(RNG.choice([0, 1]))           # 0=female, 1=male
    residence = int(RNG.choice([0, 1, 2], p=[0.48, 0.35, 0.17]))  # urban/rural/remote

    # ── Dropout label ──────────────────────────────────────────────
    # Base probability from archetype
    p_drop = a["p_dropout"]

    # Adjust based on feature values (make labels more realistic)
    if warning >= 3:
        p_drop = min(0.97, p_drop + 0.35)
    elif warning == 2:
        p_drop = min(0.90, p_drop + 0.20)
    if gpa < 1.0:
        p_drop = min(0.95, p_drop + 0.25)
    elif gpa < 1.5:
        p_drop = min(0.90, p_drop + 0.12)
    if tuition_debt and debt_amount > 20_000_000:
        p_drop = min(0.90, p_drop + 0.15)
    if failed >= 5:
        p_drop = min(0.90, p_drop + 0.10)
    if absent > 20:
        p_drop = min(0.90, p_drop + 0.08)
    if has_scholarship:
        p_drop = max(0.01, p_drop - 0.10)     # scholarship is protective
    if gpa >= 3.2:
        p_drop = max(0.01, p_drop - 0.08)

    # Add small noise for generalization
    noise = RNG.normal(0, 0.04)
    p_drop = clamp(p_drop + noise, 0.0, 1.0)

    dropout = int(RNG.random() < p_drop)

    return {
        "gpa":                    round(gpa, 2),
        "gpa_semester1":          round(gpa1, 2),
        "gpa_semester2":          round(gpa2, 2),
        "total_credits_earned":   credits_earned,
        "total_credits_required": credits_required,
        "credit_completion_rate": completion_rate,
        "failed_subjects":        failed,
        "retake_subjects":        retake,
        "absent_sessions":        absent,
        "warning_count":          warning,
        "has_scholarship":        has_scholarship,
        "tuition_debt":           tuition_debt,
        "tuition_debt_amount":    debt_amount,
        "is_policy_student":      is_policy,
        "is_poverty_household":   is_poverty,
        "gender":                 gender,
        "residence_type":         residence,
        "enrollment_year":        enrollment_year,
        "current_semester":       semester,
        "dropout":                dropout,
    }


def generate_dataset(n: int = N_SAMPLES) -> pd.DataFrame:
    print(f"⚙️  Generating {n:,} student records...")

    # Realistic enrollment year distribution (more recent years = more students)
    year_choices   = [2019, 2020, 2021, 2022, 2023, 2024]
    year_weights   = [0.08, 0.12, 0.18, 0.22, 0.22, 0.18]

    rows = []
    for i in range(n):
        archetype     = sample_archetype()
        enroll_year   = int(RNG.choice(year_choices, p=year_weights))
        row = generate_student(archetype, enroll_year)
        row["archetype"] = archetype["name"]   # keep for analysis, not training
        rows.append(row)

        if (i + 1) % 3000 == 0:
            print(f"  Generated {i + 1:,} / {n:,} records ...")

    df = pd.DataFrame(rows)
    print(f"\n✅ Done — {len(df):,} records generated")
    return df


def print_stats(df: pd.DataFrame):
    print("\n─── Dataset Statistics ─────────────────────────────────")
    print(f"Total samples      : {len(df):,}")
    print(f"Dropout rate       : {df['dropout'].mean():.2%}")
    print(f"Mean GPA           : {df['gpa'].mean():.3f}  (std={df['gpa'].std():.3f})")
    print(f"Mean warnings      : {df['warning_count'].mean():.2f}")
    print(f"Mean failed subj   : {df['failed_subjects'].mean():.2f}")
    print(f"% has scholarship  : {df['has_scholarship'].mean():.1%}")
    print(f"% tuition debt     : {df['tuition_debt'].mean():.1%}")
    print(f"% rural/remote     : {(df['residence_type'] > 0).mean():.1%}")

    print("\n  Archetype distribution:")
    for name, cnt in df["archetype"].value_counts().items():
        do_rate = df[df["archetype"] == name]["dropout"].mean()
        print(f"    {name:<22} {cnt:>5} records  |  dropout {do_rate:.1%}")

    print("\n  Dropout by warning level:")
    for w in [0, 1, 2, 3]:
        sub = df[df["warning_count"] == w]
        if len(sub):
            print(f"    warning={w}  n={len(sub):>5}  dropout={sub['dropout'].mean():.1%}")
    print("────────────────────────────────────────────────────────\n")


def main():
    df_full = generate_dataset(N_SAMPLES)
    print_stats(df_full)

    # Drop helper column before saving (not a training feature)
    df_save = df_full.drop(columns=["archetype"])

    df_save.to_csv(OUTPUT_PATH, index=False)
    print(f"💾 Saved to: {OUTPUT_PATH}")
    print(f"   Columns : {list(df_save.columns)}")
    print(f"   Shape   : {df_save.shape}")

    # Also save a small sample for inspection
    sample_path = OUTPUT_PATH.parent / "students_sample_100.csv"
    df_save.sample(100, random_state=42).to_csv(sample_path, index=False)
    print(f"   Sample  : {sample_path}")


if __name__ == "__main__":
    main()

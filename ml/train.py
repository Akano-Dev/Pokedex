"""
Train a classifier that predicts a Pokemon's Primary Type from its battle stats.

Dataset:  dataset/pokemons dataset.csv  (Kaggle Pokemon stats dataset)
Features:  Attack, Defense, HP, Sp.Attack, Sp.Defense, Speed
Target:    Primary Type  (18 classes, imbalanced)

Outputs (written to ml/model/):
    type_classifier.joblib  - the trained sklearn pipeline
    metrics.json            - accuracy / macro-F1 / baseline / per-class report
    feature_importances.json
"""

import json
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.dummy import DummyClassifier
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, classification_report, f1_score
from sklearn.model_selection import cross_val_score, train_test_split
import joblib

ROOT = Path(__file__).resolve().parent.parent
CSV_PATH = ROOT / "dataset" / "pokemons dataset.csv"
OUT_DIR = ROOT / "ml" / "model"
OUT_DIR.mkdir(parents=True, exist_ok=True)

FEATURES = ["Attack", "Defense", "HP", "Sp.Attack", "Sp.Defense", "Speed"]
TARGET = "Primary Type"
RANDOM_STATE = 42


def load_data() -> pd.DataFrame:
    # Kaggle file is Windows-1252 encoded (names like "Flabébé", "Nidoran♀")
    df = pd.read_csv(CSV_PATH, encoding="cp1252")
    df.columns = [c.strip() for c in df.columns]          # tidy header whitespace
    df[TARGET] = df[TARGET].astype(str).str.strip().str.upper()
    df = df.dropna(subset=FEATURES + [TARGET])
    return df


def main() -> None:
    df = load_data()
    X = df[FEATURES].astype(float)
    y = df[TARGET]

    print(f"Loaded {len(df)} rows, {y.nunique()} primary types.")

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=RANDOM_STATE, stratify=y
    )

    # --- baseline: always predict the most common type -----------------------
    dummy = DummyClassifier(strategy="most_frequent").fit(X_train, y_train)
    baseline_acc = accuracy_score(y_test, dummy.predict(X_test))

    # --- model ---------------------------------------------------------------
    model = RandomForestClassifier(
        n_estimators=400,
        max_depth=None,
        min_samples_leaf=2,
        class_weight="balanced",
        random_state=RANDOM_STATE,
        n_jobs=-1,
    )
    model.fit(X_train, y_train)
    preds = model.predict(X_test)

    test_acc = accuracy_score(y_test, preds)
    macro_f1 = f1_score(y_test, preds, average="macro")
    cv = cross_val_score(model, X, y, cv=5, scoring="accuracy")

    print("\n================ RESULTS ================")
    print(f"Baseline (majority class) accuracy : {baseline_acc:.3f}")
    print(f"Random Forest test accuracy        : {test_acc:.3f}")
    print(f"Random Forest macro F1             : {macro_f1:.3f}")
    print(f"5-fold CV accuracy                 : {cv.mean():.3f} +/- {cv.std():.3f}")
    print("=========================================\n")
    print(classification_report(y_test, preds, zero_division=0))

    # --- persist artifacts ---------------------------------------------------
    joblib.dump(model, OUT_DIR / "type_classifier.joblib")

    report = classification_report(
        y_test, preds, zero_division=0, output_dict=True
    )
    metrics = {
        "task": "Predict Primary Type from battle stats",
        "features": FEATURES,
        "target": TARGET,
        "n_samples": int(len(df)),
        "n_classes": int(y.nunique()),
        "baseline_majority_accuracy": round(float(baseline_acc), 4),
        "test_accuracy": round(float(test_acc), 4),
        "macro_f1": round(float(macro_f1), 4),
        "cv_accuracy_mean": round(float(cv.mean()), 4),
        "cv_accuracy_std": round(float(cv.std()), 4),
        "per_class": report,
    }
    (OUT_DIR / "metrics.json").write_text(json.dumps(metrics, indent=2))

    importances = sorted(
        zip(FEATURES, model.feature_importances_),
        key=lambda kv: kv[1],
        reverse=True,
    )
    (OUT_DIR / "feature_importances.json").write_text(
        json.dumps({k: round(float(v), 4) for k, v in importances}, indent=2)
    )

    print("Saved model + metrics to", OUT_DIR)


if __name__ == "__main__":
    main()

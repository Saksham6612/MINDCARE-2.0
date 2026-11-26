"""
Offline training and evaluation script for MindCare 2.0 recommendation model.
Note: Uses synthetic benchmark data solely to verify pipeline mechanics and compare
against the rule-based baseline. Never claim synthetic metrics as clinical patient accuracy.
"""

from pathlib import Path
import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score
from sklearn.model_selection import train_test_split

ARTIFACTS_DIR = Path(__file__).resolve().parent / "artifacts"


def generate_synthetic_benchmark(n_samples: int = 300, seed: int = 42) -> pd.DataFrame:
    rng = np.random.default_rng(seed)
    game_idx = rng.integers(0, 5, size=n_samples)
    accuracy = rng.uniform(45, 100, size=n_samples)
    response_time_ms = rng.uniform(1500, 7000, size=n_samples)
    attempts = rng.integers(4, 15, size=n_samples)
    prev_diff = rng.integers(0, 3, size=n_samples)
    avg_acc = np.clip(accuracy + rng.normal(0, 5, size=n_samples), 40, 100)
    avg_rt = np.clip(response_time_ms + rng.normal(0, 400, size=n_samples), 1200, 8000)

    # Target difficulty label: 0=easy, 1=medium, 2=hard
    target_diff = np.where(
        avg_acc < 75,
        0,
        np.where((avg_acc >= 88) & (prev_diff >= 1) & (avg_rt < 3800), 2, 1),
    )

    return pd.DataFrame(
        {
            "game_idx": game_idx,
            "accuracy": accuracy,
            "response_time_ms": response_time_ms,
            "attempts": attempts,
            "prev_diff": prev_diff,
            "avg_acc": avg_acc,
            "avg_rt": avg_rt,
            "target_diff": target_diff,
        }
    )


def baseline_predict(df: pd.DataFrame) -> np.ndarray:
    return np.where(df["accuracy"] < 75, 0, 1)


def train_and_evaluate():
    df = generate_synthetic_benchmark()
    feature_cols = [
        "game_idx",
        "accuracy",
        "response_time_ms",
        "attempts",
        "prev_diff",
        "avg_acc",
        "avg_rt",
    ]
    X = df[feature_cols].values
    y = df["target_diff"].values

    X_train, X_test, y_train, y_test, df_train, df_test = train_test_split(
        X, y, df, test_size=0.25, random_state=42
    )

    clf = RandomForestClassifier(n_estimators=100, max_depth=6, random_state=42)
    clf.fit(X_train, y_train)

    rf_acc = accuracy_score(y_test, clf.predict(X_test))
    base_acc = accuracy_score(y_test, baseline_predict(df_test))

    ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)
    out_path = ARTIFACTS_DIR / "recommender.joblib"
    joblib.dump({"model": clf, "version": "rf-v1.0-synthetic-benchmark"}, out_path)

    print(f"Synthetic Benchmark Baseline Accuracy: {base_acc:.3f}")
    print(f"Synthetic Benchmark RandomForest Accuracy: {rf_acc:.3f}")
    print(f"Saved model artifact to: {out_path}")


if __name__ == "__main__":
    train_and_evaluate()

"""Offline hybrid resume scoring using TF-IDF and MiniLM embeddings.

This module never calls a hosted model. SentenceTransformer is configured to
read only from its local cache, so an unavailable Ollama/Gemini service cannot
interrupt ML scoring and this worker makes no model downloads at runtime.
"""

from __future__ import annotations

import math
import os
from functools import lru_cache
from typing import Any, Mapping, Sequence

# Keep Hugging Face/Transformers in offline mode. The MiniLM weights must be
# present in the local Hugging Face cache before the API is used without a net.
os.environ["HF_HUB_OFFLINE"] = "1"
os.environ["TRANSFORMERS_OFFLINE"] = "1"

MODEL_NAME = "sentence-transformers/all-MiniLM-L6-v2"
EMBEDDING_DIMENSION = 384


def _to_percent(value: float) -> int:
    """Clamp a normalized similarity to 0-100 and round halves upward."""
    if not math.isfinite(value):
        return 0
    clamped = max(0.0, min(100.0, value))
    return int(math.floor(clamped + 0.5))


def score_keyword_skills(
    comparison: Sequence[Mapping[str, Any]] | None,
    fallback_score: float | int | None = None,
) -> int:
    """Return weighted coverage from the existing ATS skill comparison.

    Direct matches count fully, related/partial matches count half, and missing
    required skills count zero. If the target contains no dictionary skills,
    preserve the existing deterministic keyword-alignment score as a fallback.
    """
    rows = [row for row in (comparison or []) if isinstance(row, Mapping)]
    if not rows:
        try:
            return _to_percent(float(fallback_score)) if fallback_score is not None else 0
        except (TypeError, ValueError):
            return 0

    points = {"matched": 1.0, "partial": 0.5, "missing": 0.0}
    coverage = sum(points.get(str(row.get("status", "missing")).lower(), 0.0) for row in rows)
    return _to_percent((coverage / len(rows)) * 100.0)


def calculate_final_score(semantic_score: float, tfidf_score: float, skill_score: float) -> int:
    """Apply the requested deterministic 45/25/30 weighted score formula."""
    weighted = (0.45 * semantic_score) + (0.25 * tfidf_score) + (0.30 * skill_score)
    return _to_percent(weighted)


def calculate_tfidf_score(resume_text: str, job_description: str) -> int:
    """Compute lexical cosine similarity with scikit-learn TF-IDF."""
    if not resume_text.strip() or not job_description.strip():
        return 0

    from sklearn.feature_extraction.text import TfidfVectorizer
    from sklearn.metrics.pairwise import cosine_similarity

    vectorizer = TfidfVectorizer(
        lowercase=True,
        stop_words="english",
        ngram_range=(1, 2),
        sublinear_tf=True,
    )
    try:
        vectors = vectorizer.fit_transform([resume_text, job_description])
    except ValueError:
        # For example, both documents may contain only punctuation or stop words.
        return 0

    similarity = float(cosine_similarity(vectors[0:1], vectors[1:2])[0, 0])
    return _to_percent(similarity * 100.0)


@lru_cache(maxsize=1)
def _load_embedding_model():
    """Load the fixed MiniLM model from the local cache only."""
    try:
        from sentence_transformers import SentenceTransformer
    except ImportError as exc:  # pragma: no cover - environment/configuration error
        raise RuntimeError(
            "sentence-transformers is not installed; install server/requirements.txt"
        ) from exc

    try:
        return SentenceTransformer(MODEL_NAME, local_files_only=True)
    except Exception as exc:
        raise RuntimeError(
            f"The local {MODEL_NAME} model is not available in the Hugging Face cache. "
            "Cache the model once before running offline."
        ) from exc


def calculate_semantic_score(resume_text: str, job_description: str) -> int:
    """Encode both documents as 384-dimensional MiniLM vectors and compare."""
    if not resume_text.strip() or not job_description.strip():
        return 0

    from sklearn.metrics.pairwise import cosine_similarity

    model = _load_embedding_model()
    embeddings = model.encode(
        [resume_text, job_description],
        convert_to_numpy=True,
        normalize_embeddings=True,
        show_progress_bar=False,
    )
    if getattr(embeddings, "shape", None) != (2, EMBEDDING_DIMENSION):
        actual_shape = getattr(embeddings, "shape", None)
        raise RuntimeError(
            f"Expected two {EMBEDDING_DIMENSION}-dimensional MiniLM embeddings, "
            f"received shape {actual_shape}."
        )

    similarity = float(cosine_similarity(embeddings[0:1], embeddings[1:2])[0, 0])
    return _to_percent(similarity * 100.0)


def score_resume(
    resume_text: str,
    job_description: str | None,
    comparison: Sequence[Mapping[str, Any]] | None = None,
    fallback_skill_score: float | int | None = None,
) -> dict[str, int | None]:
    """Return the ML score breakdown, or null match scores for general checks."""
    if not isinstance(resume_text, str):
        raise ValueError("resume_text must be a string")

    target_text = job_description if isinstance(job_description, str) else ""
    if not target_text.strip():
        return {
            "semantic_score": None,
            "tfidf_score": None,
            "skill_score": None,
            "final_score": None,
        }

    tfidf_score = calculate_tfidf_score(resume_text, target_text)
    semantic_score = calculate_semantic_score(resume_text, target_text)
    skill_score = score_keyword_skills(comparison, fallback_skill_score)
    final_score = calculate_final_score(semantic_score, tfidf_score, skill_score)

    return {
        "semantic_score": semantic_score,
        "tfidf_score": tfidf_score,
        "skill_score": skill_score,
        "final_score": final_score,
    }

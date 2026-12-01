"""Dependency-light unit tests for hybrid scoring and general-readiness mode."""

from unittest import TestCase, main
from unittest.mock import patch

from hybrid_scoring import calculate_final_score, score_keyword_skills, score_resume


class HybridScoringTests(TestCase):
    def test_keyword_skill_coverage_weights_partial_matches(self):
        comparison = [
            {"status": "matched"},
            {"status": "partial"},
            {"status": "missing"},
        ]
        self.assertEqual(score_keyword_skills(comparison), 50)

    def test_no_dictionary_skills_uses_existing_keyword_score(self):
        self.assertEqual(score_keyword_skills([], 73), 73)

    def test_final_score_uses_the_requested_weights(self):
        self.assertEqual(calculate_final_score(80, 60, 50), 66)

    def test_general_readiness_does_not_fabricate_job_match_scores(self):
        result = score_resume("Readable resume text", None)
        self.assertEqual(
            result,
            {
                "semantic_score": None,
                "tfidf_score": None,
                "skill_score": None,
                "final_score": None,
            },
        )

    @patch("hybrid_scoring.calculate_semantic_score", return_value=80)
    @patch("hybrid_scoring.calculate_tfidf_score", return_value=60)
    def test_resume_result_combines_ml_and_skill_scores(self, _tfidf, _semantic):
        result = score_resume(
            "resume text",
            "job description",
            comparison=[{"status": "matched"}, {"status": "missing"}],
        )
        self.assertEqual(result["semantic_score"], 80)
        self.assertEqual(result["tfidf_score"], 60)
        self.assertEqual(result["skill_score"], 50)
        self.assertEqual(result["final_score"], 66)


if __name__ == "__main__":
    main()

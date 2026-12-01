"""Persistent newline-delimited JSON worker for the Express API's ML scorer."""

from __future__ import annotations

import json
import sys
from typing import Any

from hybrid_scoring import score_resume


def _reply(message: dict[str, Any]) -> None:
    # stdout is the worker protocol only; diagnostics belong on stderr.
    sys.stdout.write(json.dumps(message, ensure_ascii=False, separators=(",", ":")) + "\n")
    sys.stdout.flush()


def main() -> None:
    for line in sys.stdin:
        request_id: Any = None
        try:
            request = json.loads(line)
            request_id = request.get("id")
            result = score_resume(
                resume_text=request.get("resume_text", ""),
                job_description=request.get("job_description"),
                comparison=request.get("comparison"),
                fallback_skill_score=request.get("fallback_skill_score"),
            )
            _reply({"id": request_id, "result": result})
        except Exception as exc:  # Keep one bad request from killing the worker.
            _reply({"id": request_id, "error": f"{type(exc).__name__}: {exc}"})


if __name__ == "__main__":
    main()

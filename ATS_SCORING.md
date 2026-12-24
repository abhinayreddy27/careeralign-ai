# ATS Scoring Methodology — CareerAlign AI

Implemented in `src/lib/ats/engine.ts`.

## Default 100-Point Rubric (Configurable)
- **Job Keyword Matching (30 pts)**: Ratio of extracted JD keywords found in resume text.
- **Skills Matching (25 pts)**: Required technical skills coverage against JD requirements.
- **Relevant Experience & Projects (20 pts)**: Bullet depth and presence of measurable outcomes.
- **Formatting & Parseability (15 pts)**: Contact validation, length assessment, duplicate detection, and actual exported PDF text extraction test.
- **Resume Completeness (10 pts)**: Canonical schema completeness score (adapts for Fresher Mode).

## Disclaimer
Scores are transparent heuristic estimates and not official employer ATS scores or guarantees of selection.

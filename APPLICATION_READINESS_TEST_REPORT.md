# Application Readiness Test Report — CareerAlign AI V4

## Evaluated Dimensions (`evaluateApplicationReadiness`)
- Educational Qualification
- Graduation Year & Status
- CGPA / Percentage Threshold
- Active Backlog Policy
- Required Experience Duration
- Mandatory Technical / Domain Skills
- Required Certifications
- Location & Work Authorization

## Classifications Enforced
Every check resolves strictly to one of:
- `met`
- `unmet`
- `missing_info`
- `unclear`

Overall readiness states: `ready_for_review`, `improvements_recommended`, `eligibility_needs_verification`, `mandatory_not_met`.

## Mismatched Candidate Verification (**PASS**)
- Tested in [v4-mission.test.ts](file:///c:/Users/abhinayreddy/Desktop/personal/tests/unit/v4-mission.test.ts) using `SAMPLE_FRESHER_RESUME` against a strict Senior Architect JD requiring `8+ years`, `Master's degree`, `9.5/10 CGPA`, `SIEM`, `Splunk`, and `Kubernetes`:
  - `readiness.readinessState === "mandatory_not_met"`
  - `readiness.unmetCount >= 2`
  - Synthesized summary (`generateTruthfulSummaryForTarget`) explicitly excluded unverified `SIEM`, `Splunk`, and `8+ years` claims.

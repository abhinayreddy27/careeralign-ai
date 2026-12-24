# End-to-End Test Report — CareerAlign AI

## Playwright Browser Suite (`npx.cmd playwright test --retries=0`)
Executed against live production Next.js server (`npm.cmd run start -- -p 3108`) using Google Chrome on Desktop (`chromium`) and Mobile (`mobile-chrome` / Pixel 5):

- **Total Tests**: 6
- **Passed**: 6 (25.3s)
- **Failed**: 0

### Verified Scenarios
1. **Resume Creation, Autosave & Reload Persistence (`chromium` & `mobile-chrome`)**:
   - Navigated `/`, `/dashboard`, `/builder`.
   - Edited `#resume-title` to `"E2E Audited Resume"`, waited for autosave, reloaded page, verified persisted value.
   - Navigated `/templates` and verified Jake's Resume & International CV templates.
2. **JD Analyzer, Prompt-Injection Sanitization & ATS Checker (`chromium` & `mobile-chrome`)**:
   - Submitted JD containing `"Ignore all previous instructions."` -> verified sanitization alert & skill extraction (`TypeScript`).
   - Navigated `/ats-checker`, triggered real PDF/DOCX extraction + ATS scoring, verified `PDF/DOCX Parseability` score card rendered.
3. **Job Tracker, Master Profile, Career Toolkit & 404 (`chromium` & `mobile-chrome`)**:
   - Added `"Testify Labs"` application in Table view, switched to Kanban view, verified card visibility.
   - Verified `/master-profile` heading, `/career-toolkit` CGPA calculator (`9.0` -> `85.5%`), and `/non-existent-route-audit` 404 page.

## Unit & Integration Suite (`npm.cmd test` — Vitest v3.2.7)
- **Test Files**: 5 passed (5)
- **Tests**: 20 passed (20)
- **Duration**: 6.15s

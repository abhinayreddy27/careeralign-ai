# CareerAlign AI

All-in-One AI Resume Creation, ATS Compatibility Estimation, LaTeX Studio & Career Preparation Platform.

## Features
- **3 Integrated Editing Modes**:
  - **Visual Resume Builder**: 18 structured sections, drag-and-drop reordering, undo/redo, autosave, Fresher & Student mode, A4/US Letter.
  - **Word-Style Editor**: TipTap rich-text editor with headings, lists, links, alignment, font controls, and DOCX export.
  - **LaTeX Studio**: Monaco Editor with multi-file projects (`.tex`, `.bib`, `.cls`, `.sty`), live PDF preview, compilation logs, AI error explanations, and ZIP export.
- **16+ ATS-Friendly Templates**: Including MIT-licensed Jake's Resume (with attribution), Harvard, SWE, Cybersecurity, Cloud, DevOps, Data Analyst, Data Scientist, Indian Engineering Fresher, Internship, Experienced, Academic CV, Traditional ATS, Modern Minimal, and Executive.
- **Import & Export**: Import PDF, DOCX, TEX, ZIP, JSON, TXT, MD, HTML; export PDF, DOCX, TEX, ZIP, TXT, JSON, HTML, MD.
- **JD Analyzer & Transparent ATS Engine**: Configurable 100-point rubric + real exported PDF text extraction test.
- **Truthful Gemini AI Optimizer**: Server-side `@google/genai` with Zod-validated side-by-side diffs and strict anti-fabrication rules.
- **Career Suite**: Cover Letter Generator, Interview Prep (STAR), LinkedIn Optimizer, and Job Application Tracker (Table + Kanban + CSV).

## Local Development (Windows PowerShell)
```powershell
copy .env.example .env.local
npm.cmd install
npm.cmd run verify:env
npm.cmd run dev
```

Open `http://localhost:3000`.

### Optional: Isolated LaTeX Compiler (Docker)
```powershell
docker compose up -d latex-compiler
```

### Verification Commands
```powershell
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
```

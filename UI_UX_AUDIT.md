# UI/UX & Accessibility Audit — CareerAlign AI

## Viewport & Theme Testing
- **Desktop (`chromium`) & Mobile (`mobile-chrome`)**: Verified via Playwright E2E suite (`8/8` passed).
- **Responsive Overflow Check**: Verified zero horizontal overflow (`document.documentElement.scrollWidth <= window.innerWidth`) on `/` and `/templates` at `360px`, `390px`, `768px`, `1024px`, `1440px`, and `1920px`.
- **Public Mobile Navigation**: Added [public-navbar.tsx](file:///c:/Users/abhinayreddy/Desktop/personal/src/components/layout/public-navbar.tsx) with a keyboard-accessible hamburger menu (`Home`, `Templates`, `Resume Builder`, `ATS Checker`, `LaTeX Studio`, `Help`, `Sign In`), `aria-expanded`/`aria-controls`, `Escape` dismissal returning focus to the toggle button, and light/dark theme toggle.
- **Template Gallery & Homepage Previews**: Upgraded [templates/page.tsx](file:///c:/Users/abhinayreddy/Desktop/personal/src/app/templates/page.tsx) and [page.tsx](file:///c:/Users/abhinayreddy/Desktop/personal/src/app/page.tsx) to render real `<ResumePreview>` components using synthetic data instead of stock images, with a fullscreen preview modal (`role="dialog"`, A4 / US Letter toggle, `Escape` close, and `Use Template` action).
- **Light & Dark Modes**: CSS variables and `next-themes` toggle verified in both `PublicNavbar` and `AppShell`.

## Accessibility Status (WCAG 2.2 AA Target)
- **Implemented**:
  - Skip-to-main-content link (`#main-content`) in `AppShell`.
  - Accessible `aria-label`, `aria-expanded`, `aria-controls`, and `role="dialog"` attributes on navigation and modal controls.
  - Keyboard shortcuts (`Ctrl+K` Command Search, `Ctrl+S` Save, `Escape` menu/modal dismissal, up/down section reorder buttons alongside drag-and-drop).
- **Honest Assessment**: Full manual screen-reader (NVDA/JAWS/VoiceOver) and automated axe-core WCAG 2.2 AA audit across all pages has not been completed; therefore full WCAG 2.2 AA compliance is **not** claimed.

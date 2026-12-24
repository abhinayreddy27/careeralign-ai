# UI/UX & Accessibility Audit — CareerAlign AI

## Viewport & Theme Testing
- **Desktop (`chromium`) & Mobile (`mobile-chrome` / Pixel 5)**: Verified via Playwright E2E suite.
- **Bug Found & Fixed During Audit**: On 393px mobile viewports, `<header>` in [app-shell.tsx](file:///c:/Users/abhinayreddy/Desktop/personal/src/components/layout/app-shell.tsx) squeezed the page `<h1>` title to `0px` (`hidden`). Fixed with `min-h-14 flex-wrap` and `min-w-[140px]`, verified by re-running mobile Playwright tests (3/3 mobile tests passed).
- **Light & Dark Modes**: CSS variables and `next-themes` toggle verified in `AppShell`.

## Accessibility Status (WCAG 2.2 AA Target)
- **Implemented**:
  - Skip-to-main-content link (`#main-content`) in `AppShell`.
  - Accessible `aria-label` attributes on icon-only buttons, switches, and selects.
  - Keyboard shortcuts (`Ctrl+K` Command Search, `Ctrl+S` Save, up/down section reorder buttons alongside drag-and-drop).
- **Honest Assessment**: Full manual screen-reader (NVDA/JAWS/VoiceOver) and automated axe-core WCAG 2.2 AA audit across all 27+ pages has not been completed; therefore full WCAG 2.2 AA compliance is **not** claimed.

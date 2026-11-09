# IMPROVAZILLA_DESIGN.md — Improvazilla frontend design authority

> **Status: provisional.** The current look is a stopgap. Alex has said it will be replaced as soon as a
> better design language exists. Until then this file records what the code does today so new markup
> stays consistent and is easy to restyle in one pass. Update it when the design language changes.

## Rules (from Claude.md)
- Colours, borders and fonts come from `static/css/tokens.css` (`--im-*`). No hex values in components.
- Overrides go in `static/css/overrides.css` only, each with a `/* WHY: */` comment.
- Every visible string goes through `{{ _('…') }}` in templates or `imT('…')` in JS; rebuild with
  `scripts/wrap_vessel_strings.py improvazilla --apply` and `scripts/build_ja_catalog.py`.
- No browser `alert`/`confirm`: use `imAlert` / `imConfirm` (`static/js/im-dialog.js`).
- Voice: light, comedic improv tone. Money, permissions/login and ND mode copy stay plain and clear.

## Components in use today
| Piece | Classes |
|---|---|
| Buttons | `im-btn-primary`, `im-btn-outline`, `im-btn-danger` (min height 32px) |
| Panels / cards | `im-panel`, `im-badge` (`-teal`, `-red`, `-gold`, `-surface`), `im-empty` |
| Forms | `im-input`, `im-select`, `im-textarea`, `im-form-label` |
| Tables | `im-table` |
| Headings | `im-display` |
| Pills | `im-pillbtn`; payment pills `im-pay` (`is-paid`, `is-free`, `is-part`) |

## ND mode (data-mode="nd")
- Teacher home (`partials/_nd_teacher_home.html`, Ensemble Room, teacher view only): one centered card,
  search box, seven task buttons (classes, attendance, notes, ideas, deploy challenge, message class,
  message student), plus search-only extras (review challenge answers, Class Reports, Scene Library).
- Every task is a step flow: one decision per screen, progress bar, Back/Next, finish screen.
- Rewards: bar pulse on each step, tapped choice pops, finish check + `ndCelebrate` toast + one-liner,
  and a per-day tasks-done counter (stored in the browser). All motion stops under `prefers-reduced-motion`.
- Styles: the `.im-ndt-*` block at the end of `static/css/nd-mode.css` (tokens only).
- Home cards: teacher (`partials/_nd_teacher_home.html`, Ensemble Room), student (`partials/_nd_student_home.html`,
  Profile) and stage manager (guided box in `admin.html`) share one card (`im-nd-modal-card`), one step engine
  (home, flow, done) and the same rewards. The standard page is kept in the DOM but `hidden` in ND.
- Layout rule: the full-screen `.im-ndt` container aligns to the top (clear of the fixed ND header) and the card
  uses `margin:auto`, so short cards centre and tall ones scroll. Never centre with `align-items:center`.
- Phone rule: no text is cut off. Select labels, history lines and reel results wrap; only table cells scroll.
- Wizard for slide-over forms: `static/js/nd-wizard.js`; toasts and confetti: `static/js/nd-celebrate.js`.

## Roles
Owner can preview Teacher and Student via the role switcher; the preview shows exactly that role's
sidebar and pages. Money is admin-only. No volunteers and no terms at this school.

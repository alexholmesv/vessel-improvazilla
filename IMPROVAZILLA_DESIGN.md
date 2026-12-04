# IMPROVAZILLA_DESIGN.md — ImprovazApp frontend design authority

> **Name (2026-12-04):** the app is **ImprovazApp** (was Improvazilla); the logo reads IMPROVAZAPP. The vessel slug,
> folder, this file's name and the `--im-` token prefix keep the old name on purpose.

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
- Finance home (`partials/_nd_finance_home.html`, `/backstage/finances` in ND, owner/finance access only): same card and
  engine. Main buttons: How are we doing?, Record a payment, Who owes what, Who might walk. "Fix a payment" and
  "Delete a payment" are search-only; delete ends on a confirm card (who, amount, date). Money copy is plain. The page data
  is read once at render, so returning home after any change reloads it. The step engine is currently copied in the
  teacher, student and finance partials (shared include queued).
- Chrome: ND always starts with the header and sidebar hidden (sessionStorage keys cleared on toggle). Students have no
  sidebar in any mode (their dashboard is the Profile page).
- Wizard for slide-over forms: `static/js/nd-wizard.js`; toasts and confetti: `static/js/nd-celebrate.js`.

## Header on small screens
Up to 1023px the header is logo plus a hamburger only; language, inbox, ND, role and profile controls live in the drawer
(`#im-nav-toggle`, `body[data-nav-open="1"]`). Students get a drawer with controls only.

## Live challenges (voting model, same as BigYes)
- Teachers post a challenge to one class or to "All classes" (empty `class_id`; every student enrolled in any class sees it).
- Students answer within 30 seconds of accepting; the answer window is 48 hours. Everyone (students and teachers) sees all
  answers after answering and gets one changeable vote, never for their own answer. Teachers do not pick winners.
- Voting stays open until a teacher closes it or 24 hours after the answer window. Most votes wins; ties all win and all get
  the points; no votes means no winner. Closed ties show "Tie: everyone tied gets the points."
- Code: `vessel_engine/modules/challenges/voting.py` (rules), `feed.py` (what each viewer sees).

## Translations
Every JS string (`imT`) also has to exist in `translations/messages.pot`, or it stays English in Japanese. After
`wrap_vessel_strings.py --apply`, add the new msgids to the `.pot`, translate them in `scripts/i18n/improvazilla_ja.py`
and run `build_ja_catalog.py`; `tests/test_i18n_js_catalog.py` fails if one is missing. A new `.mo` needs a server restart.

## Roles
Owner can preview Teacher and Student via the role switcher; the preview shows exactly that role's
sidebar and pages. Money is admin-only. No volunteers and no terms at this school.

## Background
Login uses the sunburst stage (`.im-stage`). On desktop (>=1024px, standard mode) the same sunburst is a fixed far background on `html`; sidebar and main are plain-colour panels on top. ND mode and phones stay plain.

## Showcases (Phase 16)
Tokens only, all rules in `static/css/showcases.css`. Status badges reuse `im-badge-teal` (eligible) / gold (can qualify) / red (cannot).
Student cards: `.im-sc-card` on `--im-surface-200` with a teal progress bar; the eligible banner is gold with dark ink. Dynamic text is set with `textContent`; confirmations use `imConfirm`. ND mode: step flow "My showcases".

### Showcases page, ND tooltip and phones (2026-11-19)
- `/showcases`: class cards with unit rows (tokens only, `.im-scd-*` in showcases.css). ND version is a step flow (`.im-ndt-*`).
- ND switch tooltip (`.im-tipwrap`/`.im-tip`, components.css): explains ND = neurodivergent.
- Phones (<=600px): `.im-table` scrolls sideways, stat grids wrap, ND choice buttons wrap long text (`nd-mode.css`).

## Emails (2026-11-20)
Every ImprovazApp email must look like ImprovazApp, and its styling is Tailwind like the rest of the app. Source lives in `email/`:
`templates/<name>.html` (Jinja + Tailwind classes only), `tailwind.config.js`, `input.css`, `build.sh`, and the generated, committed `tailwind-build.css`.
- Email clients cannot read CSS variables or stylesheets, so the email Tailwind config is separate from `static/tailwind.config.js`: literal hex colours copied
  from `tokens.css` (day values), px instead of rem, preflight and the opacity plugins off. When `tokens.css` changes, update the hexes in the same step.
- After editing a template or the config run `bash email/build.sh` (from `instances/improvazilla`) and commit `tailwind-build.css`.
- Preflight is off, so any element with a partial border (`border-b-4`, `border-t-2`) also needs `border-0`, or the other sides draw a default 3px border.
- At send time the engine (`shared_backend/services/vessel_email.py`, `premailer`) renders the template and inlines this CSS into `style=""`. The engine has no
  vessel styling, so changing this folder cannot alter any other vessel. BigYes keeps its own inline-styled emails; a new vessel adds its own `email/` folder.
- The look: gold page, cream card, red header band with Anton headline, gold stripe, ink linework, "Studio Gokko presents" eyebrow. Win email: the prize is the
  centrepiece (huge Anton title on a dashed ticket stub, red badge, points cost in bold below). Copy is improv voice (money/login mails stay plain).
- Voice is part of the rule (Alex, 2026-11-23): improv wording, not just the look. Done: promo win, password reset (`password_reset.html`; copy in `vessel_engine/password_reset.py`). Still generic engine emails: payment reminder (`routes/finance.py`), shift assignment (`modules/shifts/routes.py`), owner invite (`kotodama_admin/routes.py`). Convert when used here.

## Prize Draw page (2026-11-20)
`/redeem-points` (link card on Profile only, no sidebar entry). Tokens only, styles in `static/css/promotions.css`, logic in `static/js/redeem-points.js`. Balance banner, one DRAW button (random prize the student can afford, confirm via `imConfirm`), reel animation (skipped under reduced motion), then a win modal: "YES, AND... YOU WON!", the prize ticket (prize name large, badge, `XXX-XXX` code, cost, date), confetti (`window.ndConfetti`), Save ticket (canvas PNG, colours read from tokens), Print ticket (`#rp-print` + `@media print`), Esc/Back closes. "My tickets" lists past tickets with View ticket; staff mark a ticket used by code.


## Phones (2026-11-23)
Every new view is checked at ~390px before commit. Tables: just use `<table class="im-table">`; `js/im-table-scroll.js` wraps it in `.im-table-scroll` (sideways scroll, 560px floor). Never put `display:block` on a table.

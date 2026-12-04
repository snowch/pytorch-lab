# Interface review

## Shared header icon controls

UX and learning-design review: compact Material 3 theme/offline actions replace header text controls; 48px targets, action labels, tooltips and focus outlines preserve discoverability and keyboard access. Existing native theme handlers, offline verification, saved work, runner controls and subject-specific links remain authoritative. The saved badge requires a verified current offline copy; an update dot identifies an offered update. Go keeps a status icon because it offers no complete offline copy. No lesson sequence, teaching claims or prerequisites change. Review phone/tablet/desktop, both themes, keyboard, storage denial and the real save/update state transitions. Functional evidence is recorded with the change; it does not establish learning effectiveness.


## Visible header labels (2026-11-26)

UX and learning-design review: retain the Material symbols and add visible
**Offline** and **Theme** labels so touch users can identify the actions without
a tooltip. The Code runner name and state, subject-specific tools, native theme
preferences and verified offline/update badges remain. Controls fit their text,
use at least 48px touch targets, and wrap on narrow screens rather than hiding
labels. No execution, lesson instructions, progress or saved-work contract changes.
The shared [course design guide](https://github.com/snowch/cuda-python-lab/blob/main/docs/course-design-guide.md#theme-and-offline-icons)
records this rule. Validation covers the built header at 320, 390, 820 and 1440px
in both themes, keyboard focus, modal opening/Escape, persistence and project-local
asset requests. Functional checks do not establish learning effectiveness.

## Code runner panel consistency

UX review: the compact, header-anchored runner panel follows the CUDA Python
reference. It retains a labelled 48px header action, semantic badge, keyboard
focus, Escape and light-dismiss without a blocking overlay; the first-use
and recovery dialogs remain modal. The panel uses measured WASM allocation
and successful run duration only, maintains the current idle preference, and
fits narrow/short viewports with internal scrolling. Reviewed desktop light
and 390px dark screenshots plus independent 320/390/820/1440px light/dark
controls, geometry, toggle and keyboard checks. Scrolling beyond the header
keeps the non-modal panel in view; Escape restores visible focus, SPA lesson
changes close the panel, and replacing lifecycle controls transfers focus.

Learning-design review: the same real CPU PyTorch runner, first-use consent,
saved code/predictions/results/plots, example progression and recovery remain.
Explicit Start prepares without executing learner code; freeing memory does
not discard results. All 26 examples passed real WebAssembly execution
(`npm run check`). Opening the stopped panel makes no runtime requests.

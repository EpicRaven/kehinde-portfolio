# Design notes — removing the "AI-generated" look

The site is functionally complete, but it leans on several visual tropes that read as "AI template".
Work through these in priority order; the **high** items carry most of the effect.

## High priority

1. **Replace the fake terminal + typing tagline.**
   - Now: a `~$` rotating typewriter in the hero, plus a fake terminal running `platform up --env prod` and ending in `✓ deployed · monitored · reproducible`.
   - Why: the "developer typing in a terminal" hero is the single strongest AI-portfolio tell.
   - Fix: one static headline + one static sub-line. Replace the terminal visual with something real — a muted "currently building kenv" card, or an actual screenshot of kenv/InsightForge. No fabricated logs.

2. **Drop the sparkles icon.**
   - Now: brand mark, the AI Engineering card, and the "RAG & agents" chip use `i-sparkles`.
   - Fix: swap to `i-terminal`, `i-layers`, or a new `git-branch` glyph. Sparkles is the "AI" emoji of the template world.

3. **Remove gradient text.**
   - Now: "and the platforms" uses `text-gradient`.
   - Fix: solid foreground; if you want emphasis, use a single accent color or an underline. No purple→cyan gradient.

4. **Remove the floating hero chips.**
   - Now: MLflow / FastAPI / RAG & agents float around the hero visual.
   - Fix: delete them, or list the stack as quiet, static chips under the summary.

## Medium priority

5. **Kill the auto-scrolling tech ticker (marquee).** Replace with a static "stack" row or fold into Skills. Motion that runs on its own reads as decoration.

6. **Remove tilt + magnetic hover** (or keep magnetic on primary buttons only). Card tilt on pointer-move is a very common template gimmick.

7. **Simplify the ambient background.** Drop the three blobs and the noise layer; keep a single subtle gradient or solid. The "aurora mesh + noise" look is a strong AI tell.

8. **Fix the hero metrics.** "Platform domains: 5" is invented. Replace it with a real fact (location, "currently building kenv", or study-group lead). Keep "2+ years" and the project count only if they're true.

## Lower priority / copy

9. "Hire me" → "Let's talk" or "Say hello" (less transactional).
10. Trim em-dashes in body copy; prefer plain sentences. Keep a couple for rhythm only.
11. Confirm `main.js renderMetrics()`: it rebuilds `.metrics` from `data/content.json` using `m.value` + `m.suffix`, but the JSON has `"value": "2+"` with no suffix — so the `+` can be lost. Align the data shape with the renderer or the inline HTML.

## Keep

- Local inline SVG icons — no network fonts or icon CDNs.
- Reduced-motion support, skip link, and `aria-live` form feedback.
- Real project names and links — that's what makes it feel genuine.

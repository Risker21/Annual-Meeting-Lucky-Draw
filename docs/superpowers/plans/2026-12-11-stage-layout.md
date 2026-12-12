# 舞台层级与旋转轨道改版 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Improve stage hierarchy and restore a broad, legible orbit for small rotating name cards.

**Architecture:** Keep the existing single-page app. Tune the final CSS overrides and canvas orbit geometry in place; rebuild the offline archive from the same source files.

**Tech Stack:** HTML, CSS, Canvas 2D, JavaScript, PowerShell ZIP tooling, existing Playwright browser harness.

---

### Task 1: Tune stage hierarchy and safe areas

**Files:**
- Modify: `styles.css`

- [ ] Adjust stage title, prize heading, center emblem, controls, and footer sizes/positions for clear reading order.
- [ ] Add compact viewport rules for the 1440×900, 1920×1080, and laptop layouts.
- [ ] Keep winner-card sizing independent from rotating canvas plaques.

### Task 2: Tune orbit geometry

**Files:**
- Modify: `effects.js`

- [ ] Keep `ringCounts` at `[10,14,18]`, original small plaque dimensions and tangential rotation.
- [ ] Position the ellipse around the title and button safe areas; retain the original ellipse character while widening its visible sweep.
- [ ] Fade plaques based on measured title and controls boundaries, without broadly hiding the center or edge cards.

### Task 3: Verify and package

**Files:**
- Modify: `金运年会抽奖-离线版.zip`

- [ ] Run the existing browser flow and inspect screenshots at the target viewports.
- [ ] Fix any remaining overlap or clipping, then regenerate the offline ZIP.
- [ ] Confirm `effects.js` parses and the ZIP contains the current source files.

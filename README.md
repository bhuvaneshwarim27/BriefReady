# BriefReady (Team Codology)

Turns one pasted client request into an editable, evidence-backed project brief.

## Run
Open `index.html` in a browser. Keep `engine.js` beside it. Tests: `node test.js`.

## Features
Evidence-linked review, client-answer capture that updates the brief, a readiness score (share of 8 standard decisions settled, not a quality or confidence measure), and feature, page-count, budget and deadline conflict flags.

## Architecture
- `engine.js`: splits the request into clauses, applies keyword and vague-word rules, checks missing decisions and conflicts, builds the brief.
- `index.html`: input, source highlighting, editing, checklist, copy.

## Decisions
- Rules only, no LLM yet (a change from the Round 1 plan): no API key, no data leaves the browser, and quotes are exact slices of the input.
- Vague or unrecognised wording is never marked Confirmed.

## Privacy
Nothing is stored or sent by the app.

## Known limitations
- English only, keyword based. It can miss or misclassify requirements, so review every result.
- Conflict checks cover only page counts, budgets, deadlines and included/excluded features.
- Client answers are typed by the user, not verified, and not saved after reload.
- Checklist ticks are not saved.

## Disclosure
The first version of the code and this README was generated with Claude (AI). No third-party libraries.

## Team
Bhuvaneshwari (Frontend), Akshata (Development tools), Gouri (Documentation), Anjali (Backend). Update with what each person actually did.

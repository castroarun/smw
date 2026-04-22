# SMW Meeting Notes · v3 (Swiss)

Structured visual summaries of team calls, hosted on GitHub Pages.
Design language: Swiss Modernist / Bauhaus poster — Archivo Black + Manrope + DM Mono, red/yellow/blue/cream on ink.

## Structure

```
smw-site/
├── index.html              # Landing · hero + search + tag filter + results
├── meetings.json           # Single source of truth (tags + keywords included)
├── README.md
├── AGENT_INSTRUCTION.md    # Paste this into a Claude Project's Custom Instructions
├── assets/
│   ├── shared.css          # Full Swiss design system
│   ├── sidebar.js          # Dynamic sidebar from meetings.json
│   └── search.js           # Landing search + filter + stats
└── meetings/
    └── 2026-04-22-sathish-raj.html
```

## Adding a new meeting

**Agentic (recommended):** open the "SMW Meeting Summaries" Claude Project, paste the Zoom transcript. Claude returns the HTML file + the JSON line. Drop both into the repo.

**Manual:** copy the structure of an existing meeting page, update content, append a line to `meetings.json`. Each entry needs:

```json
{
  "id": "2026-05-06-speaker-slug",
  "title": "Talk title",
  "speaker": "Speaker Name",
  "date": "2026-05-06",
  "date_display": "May 6, 2026",
  "summary": "One sentence under 140 chars.",
  "file": "meetings/2026-05-06-speaker-slug.html",
  "tags": ["tag-one", "tag-two"],
  "keywords": "free text space separated searchable terms"
}
```

## Features

- **Search:** client-side, instant, matches title/speaker/summary/tags/keywords with weighted scoring and mark highlighting.
- **Tag filters:** click-to-AND. Tag links on meeting pages deep-link back to `index.html?tag=foo` with the filter pre-applied.
- **Keyboard shortcut:** press `/` on the landing page to focus search.
- **Stats:** hero auto-counts meetings, speakers, tags.
- **Responsive:** collapses cleanly on mobile.
- **Zero build:** pure static HTML/CSS/JS. GitHub Pages serves it as-is.

## Publishing on GitHub Pages

1. Upload folder contents to `castroarun/smw` repo root.
2. Settings → Pages → source `main`, folder `/ (root)`.
3. Live at `https://castroarun.github.io/smw/` within ~60 seconds.

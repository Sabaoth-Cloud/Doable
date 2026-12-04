---
version: 2
slug: "src-app-page-tsx"
primary_target: "src/app/page.tsx"
related_targets: ["src/app/(auth)/layout.tsx", "src/app/(legal)/layout.tsx"]
---

# Surface brief: Doth landing (`/`)

Scope: the marketing landing page; legal and auth layouts share its type. Mode: Persuade.

Audience: non-technical founders first, then freelancers and developers, then operations and product teams. Job: decide Doth can turn their idea into a live app, and start. Action: write the prompt in the hero and press Start building; the prompt carries into signup or the dashboard. A second prompt closes the page; each use case has its own Start building.

Constraints: Botanical Signal palette, no invented claims or numbers, no em dashes or decorative Unicode, 360px and desktop, reduced motion, GSAP Standard License (no visual animation builder use).

## Direction contract

THESIS: One isometric Doth object stands across the horizon ribbon: the chat that asked for an app, the app running live beside it, the previous version as a dashed ghost, all on the database that comes included. Refuses the centred headline over a glowing prompt box above a screenshot and card grid.

COMPOSITION: 100svh hero. Headline and prompt on alabaster at left, the object at right with its base dropping through the ribbon into the obsidian band, which carries one line of explanation and a scroll cue. Five sections: hero, pinned How it works, Use cases switcher, What's included, FAQ with a closing prompt.

MOTION: GSAP. The hero object assembles once on load, part by part. How it works pins on wide screens and the studio gains one part per step as you scroll. Persona and closing figures assemble when they enter view or their tab opens. Everything renders complete without JS or with reduced motion.

TYPE: Funnel Display for headings, Funnel Sans for everything else. No kickers, no mono-caps labels; step numbers stay because the order matters.

Unresolved: real studio captures (blocked on the local API and platform AI, PR 4); Doth contact addresses; legal text.

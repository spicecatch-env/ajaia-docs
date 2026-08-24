# AI workflow note

## Tools used

I used Codex as a development partner for implementation planning, component scaffolding, styling iterations, build/test execution, and browser-based visual QA.

## Where AI sped up the work

AI was most useful for quickly shaping a coherent component hierarchy, identifying the minimum API and data model for this timeboxed scope, and accelerating the initial purple business-interface styling. It also shortened the feedback loop by surfacing build issues and helping check the rendered product against the desired hierarchy.

## Judgment applied

I chose not to use AI suggestions that would add a heavy rich-text dependency, authentication provider, or hosted database to this constrained assignment. Those options would increase setup and deployment risk without improving the reviewer’s ability to verify the requested core flows. I also kept the editor feature set intentionally small instead of presenting a shallow Google Docs clone.

## Verification

- Ran a TypeScript production build.
- Ran an automated access-control test for owner, shared editor, and unauthorised user behavior.
- Started the built Node application and inspected the actual workspace in a browser.
- Checked the hierarchy, purple theme, Poppins typography, edit toolbar visibility, seeded documents, and save state on the rendered page.

The resulting code and UX still reflect deliberate product and engineering choices; AI supported execution rather than replacing review or ownership.

# AI log

A running record of what AI tools did in this repository. Sessions 1 to 3 built the backend and are recorded there.

## Session 4: accounts, route directory and landing page (December 2026)

**Tool:** Claude Code (Claude Opus 5.5)

**What Claude did**
- Looked at the student's reference screenshots, and proposed visual directions in words before building anything.
- Planned and wrote the design system, page shell, router, API client, login session, account pages, route directory, map, saved routes, contributions and landing page.
- Wrote the layout maths that turns route coordinates into the transit diagram.
- Drew the icons and the three placeholder drawings as SVG.
- Wrote the browser tests and the GitHub Pages workflow.
- Found and fixed these problems while testing:
  - An error message that appeared while the submit button was being pressed moved the button, so the press was lost.
  - After typing a search, the first press on a ticket was lost, because leaving the text box searched again and replaced the list. The check on the live site found this one.
  - A login that had run out after 7 days asked people to log in without saying why.
  - The map credit could not be read in dark mode.
  - Two lines of the diagram lay on top of each other on phones.

**What the student decided**
- Wrote the design rules: one font, the yellow, black, red and off-white palette, no stock photos and no invented numbers.
- Chose the ticket design with the transit diagram from the second proposal as its centrepiece.
- Reviewed and approved the plan.

**Still to be checked by the student**
- The wording on each page, and whether the diagram matches how the routes really connect.
- The site on a real phone, outdoors.

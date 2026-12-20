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

## Session 5: iPhone fixes and polish (December 2026)

**Tool:** Claude Code (Claude Opus 5.5)

**What Claude did**
- Added an iPhone (WebKit) and an Android phone to the browser tests, and reproduced the broken icons there before changing them.
- Moved the outline settings inside each icon of `assets/icons.svg`. WebKit ignores a style block in an icon file that another page uses.
- Added space for the notch, screen heights that follow Safari's toolbar, hover styles only for a mouse, and a map that lets one finger scroll the page.
- Added a first view with the real headline and grey shapes, so the page is not blank while the scripts load.
- Rewrote how the diagram chooses its lines, so that they go around stop names and around stops they do not serve. Where a phone leaves no way around, a plate hides the line behind the name.
- Made the directory map open with every place in view, and filled the empty space under the tickets on the landing page.
- Found and fixed these problems while testing:
  - The fade between pages crashed the WebKit browser used for testing. It was only decoration, so it was removed.
  - WebKit painted the outline of each letter over the letter before it in the diagram's stop names.
  - A fast scroll could leave the lines of the diagram hidden.
  - Leaflet brightens the edges of overlapping map tiles, which showed as thin lines.

**What the student decided**
- Found the broken icons on a real iPhone and named the likely cause.
- Listed the polish to be done, and asked for iPhone tests that fail when an icon is not drawn.
- Reviewed and approved the plan.

**Still to be checked by the student**
- The header, the menu and the bottom edge on a real iPhone. The test browser cannot imitate the notch.

## Session 6: delay reports and safety guide (December 2026)

**Tool:** Claude Code (Claude Opus 5.5)

**What Claude did**
- Compared the student's brief with the code before planning, and listed four points where they differed.
- Planned and wrote the report form, the Live delays page, the red badge on tickets, the guide, the bookmarks page, the offline guide, the new links and icons, and tests for each.
- Moved the saved route logic into shared files, because bookmarks work the same way.
- Found and fixed these problems while testing:
  - A report of 2 hours and 40 minutes ago said "3 hr ago" while it was still marked "Current".
  - With seven links, the account buttons no longer fitted in the phone menu.
  - The tests had been running through an editor's Live Server, which adds its own script to the page. They now start their own server on port 5600.
  - Entries left over from the API tests showed up in the guide. The test database is now emptied before each run.

**How it works**
- **Delay reports.** `routeReports.js` shows the latest five reports of a route and the button that opens `reportForm.js`. The API answers with the finished report, so it is put on top of the list without loading anything again. Minutes are optional on the website, but the API wants a number, so an empty field is sent as 0 and shown as "Queue" without minutes.
- **What counts as delayed.** `state/delays.js` holds the rule in one place: the newest report of a route is under 3 hours old and is not "clear". The diagram, the tickets and the "Current" label all ask that file.
- **Live delays page.** `pages/delays.js` loads the latest 100 reports, which is the most the API gives. The API filters by route, and the page itself filters by type. Both choices are kept in the address.
- **Guide.** The whole guide is one small answer, so `pages/guide.js` loads it once and filters it on the device. The topic and the search are kept in the address. Each entry has its own page, such as `#/guide/3`.
- **Bookmarks.** `state/memberList.js` is a list that belongs to the logged-in user. Saved routes and bookmarks are two such lists. `ui/memberToggle.js` is the button that adds or removes one item, and tells every other button on the page.
- **Offline guide.** `sw.js` is a service worker: a script the browser runs between the site and the network. It stores the site's files and the public guide. It always tries the network first and uses the stored copy only when that fails. It never stores accounts, bookmarks or reports.

**What the student decided**
- Wrote the brief and the quality rules.
- Chose the time board for Live delays, separate reading pages for the guide, and the red badge on every ticket.
- Reviewed and approved the plan.

**Still to be checked by the student**
- The wording of the form and the guide pages.
- The offline guide on a real phone: open the site once, switch on flight mode, then open the guide.

**Fixes after the student's check of the live site**
- The student saw a console error about fetching a script on every page. The address of `sw.js` contained the API address as a parameter, so anything that blocks or filters the API address also blocked this file. `sw.js` is now a module that reads the address from `js/config.js`, and its own address is plain. Claude could only reproduce the error by blocking requests like this, not in an ordinary browser.
- The student found that a route removed on the Saved page stayed visible until a reload. `ui/memberCards.js` now takes the card away at once, for saved routes and bookmarks.

## Session 7: admin pages (December 2026)

**Tool:** Claude Code (Claude Opus 5.5)

**What Claude did**
- Read the admin API before planning, and listed what it does that the pages have to explain.
- Planned and wrote the admin pages, the "Admins only" page, the links to them, and tests for each.
- Moved the fields of the "Add a route" form into a shared file, so an admin edits a route under the same rules.
- Found and fixed these problems while testing:
  - Two edit forms open on one page gave their fields the same id, so a label could belong to the wrong field.
  - The icon test misread a tick inside a round badge, because it took its background colour from outside the circle.
  - On a phone, the Remove button dropped onto a row of its own.
  - The six links of an admin did not fit in the header at the old width, so the menu now takes over below 1120 px.

**How it works**
- **Access.** `router.js` marks four addresses with `needsAdmin`. Anyone else gets `pages/adminsOnly.js`, and no admin request is sent. This only decides what to show. The API reads the role from the database on every admin request and answers 403 to everyone else. If that happens to someone whose role was removed, `api/admin.js` corrects the stored role and the same page appears.
- **Overview.** `pages/admin/overview.js` shows one answer from `/admin/stats`. `ui/hourChart.js` draws 24 SVG bars. Each bar is as high as its share of the busiest hour. Pointing at an hour changes the sentence above the chart. The drawing is hidden from screen readers, which get the sentence and a real table with the same numbers.
- **Checking routes and reports.** Both pages use `ui/reviewList.js`: a filter, a count, and 10 items at a time. After a decision, the item is drawn again with the API's answer. If it no longer fits the filter, it leaves the list and the focus moves to the next item.
- **Editing a route.** `ui/routeForm.js` is the "Add a route" form with the current values filled in. The limits are in `validation/rules.js`, and the API checks them again.
- **Flagging.** A flag needs a reason. The API hides a flagged report from the route page, Live delays and the red marks. The admin still sees it and can unflag it.
- **Guide.** `pages/admin/guide.js` uses one form to add and to edit. The categories come from the API.
- **Deleting.** `ui/confirmDialog.js` is a `<dialog>`, which keeps the focus inside and closes with Escape. It names the item, says what else is deleted, and starts on Cancel.
- **No stale pages.** The site remembers routes, delays and the guide for a while, to send fewer requests. Every admin change clears what it affects, so the directory and the guide are right at once.

**What the student decided**
- Wrote the brief and the quality rules, and asked for a chart without a library.
- Chose the "Inspector's desk" design, and to keep flagged reports hidden from commuters.
- Reviewed and approved the plan.

**Still to be checked by the student**
- The wording of the admin pages and the confirm steps.

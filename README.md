# RouteWise Commute: Frontend

## Project overview

RouteWise Commute is an urban transit guide for Accra. Commuters can look up tro-tro, shared taxi and bus routes with typical fares, travel times and peak-hour notes, save the routes they take, add routes that are missing, report delays, and read a safety and etiquette guide.

This repository holds the website, written in plain HTML, CSS and JavaScript with no framework and no build step. The API is in [routewise-backend](https://github.com/23codinggod/routewise-backend).

## Deployment links

- Frontend (GitHub Pages): https://23codinggod.github.io/routewise-frontend/
- Backend (Render): https://routewise-backend-esdi.onrender.com

Render's free tier sleeps after 15 minutes without visitors, so the first visit can take about a minute. The site shows a "Waking the server" message while it waits.

## Login details

- Commuter account: `Username: testuser@example.com | Password: password123`
- Admin account: `Username: admin@example.com | Password: admin12345`

## Feature checklist

Ticked items work on the website. The others work in the API, and their pages are still to be built.

**1. Commuter accounts and saved routes**
- [x] User registration and login
- [x] Profile with a home area and a work or campus area
- [x] Save favourite routes
- [x] Edit profile details

**2. Route and fare directory**
- [x] Browse route entries, as a list and on a map
- [x] Contribute route entries, and follow their review
- [x] Search and filter by origin, destination, transit mode or fare range

**3. Live delay reports and commuter education**
- [x] Log traffic, queue and delay updates on a route
- [x] View recent status updates
- [x] Safety and etiquette guide
- [x] Filter the guide
- [x] Bookmark guide entries

**4. Admin route verification and analytics**
- [ ] Admin actions restricted to an admin role
- [ ] Approve, edit or remove route entries
- [ ] Flag inaccurate reports
- [ ] Manage guide entries
- [ ] Summary statistics

## Run it locally

You need Node.js 24. It only runs a small local web server and the tests. The site itself needs no Node.js.

```bash
git clone https://github.com/23codinggod/routewise-frontend.git
cd routewise-frontend
npm install
npm start
```

Open http://localhost:5500/routewise-frontend/.

On `localhost` the site uses an API at `http://localhost:3000`, so start the backend too, as its README explains. The address is set in one place, `js/config.js`.

### Tests

The browser tests start a real copy of the backend on its **test** database, so clone both repositories into the same folder and set `TEST_DATABASE_URL` in `routewise-backend/.env`. Stop any backend that is already using port 3000.

```bash
npx playwright install chromium webkit
npm test
```

This runs the tests in two parts. The tests that approve routes, flag reports and edit the guide go last, because other tests count what is on the site.

The tests serve the site on port 5600, so `npm start` or an editor's own server on port 5500 can keep running. Each test runs as an iPhone (WebKit, the engine of every iPhone browser), an Android phone, a tablet and a desktop, in light and dark. For one of them, run `npx playwright test --project=iphone-light`. To save a picture of every page into `screenshots/`, run `npx playwright test screenshots`.

## Add your own photos

Put a WebP file with the exact name below in `assets/photos/`, then commit and push. It replaces the drawing in that place, with no code change. Until then the browser console lists the missing photo as a 404, which does no harm.

| File | Size | Where it appears |
|---|---|---|
| `station.webp` | 1600 x 1000 | Landing page, beside "Is your route missing?" |
| `street.webp` | 1200 x 1600 | Beside the login and register forms, on wide screens |
| `boarding.webp` | 1200 x 1500 | Beside the "Add a route" form, on wide screens |

The text that describes each photo to blind visitors is the `alt` value next to its name in `js/landing/features.js`, `js/pages/accountLayout.js` and `js/pages/contribute.js`. Change it if your photo shows something else.

## How the code is organised

| Folder | What it holds |
|---|---|
| `css/` | `tokens.css` has every colour, size and space. The other files style one part each |
| `js/router.js` | Chooses the page from the part of the address after `#` |
| `js/api/` | Every request to the backend |
| `js/state/` | The logged-in user, saved routes, bookmarks and current delays |
| `js/ui/` | Shared pieces, such as the ticket and the form fields |
| `js/validation/` | The same rules as the backend, so mistakes show before sending |
| `js/diagram/` | The route diagram: layout maths, drawing, movement and interaction |
| `js/map/` | The Leaflet map |
| `js/landing/`, `js/pages/` | The pages |
| `sw.js` | Keeps the safety guide readable offline. New files in `css/` and `js/` must be added to its list, and a test checks that |

## Credits

- [Inter Tight](https://github.com/rsms/inter) font, SIL Open Font License, copied in `assets/fonts/OFL.txt`
- [Leaflet](https://leafletjs.com) 1.9.4, BSD 2-Clause licence
- Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors

## AI accountability and attribution log

| AI tool | Task | What the student modified or verified |
|---|---|---|
| Claude Code (Claude Opus 5.5) | Proposed the visual directions and planned the website | Chose the ticket design with the transit diagram as its centrepiece. Set the font, palette and design rules. Reviewed and approved the plan |
| Claude Code (Claude Opus 5.5) | Wrote the design system, page shell, landing page, diagram and map | _Student to fill in_ |
| Claude Code (Claude Opus 5.5) | Fixed the iPhone icons, added iPhone tests, and polished the first load, diagram and map | Found the broken icons on a real iPhone, named the likely cause, and listed the polish to be done |
| Claude Code (Claude Opus 5.5) | Wrote the account, directory, saved route and contribution pages | _Student to fill in_ |
| Claude Code (Claude Opus 5.5) | Wrote the delay report form, Live delays page, safety guide, bookmarks and offline guide | Wrote the brief, chose the layout of both pages and the red badge on tickets, and approved the plan. _Student to add what they checked_ |
| Claude Code (Claude Opus 5.5) | Wrote the admin pages: access, overview with the hour chart, checking routes and reports, and the guide editor | Wrote the brief, chose the design, kept flagged reports hidden, and approved the plan. _Student to add what they checked_ |
| Claude Code (Claude Opus 5.5) | Wrote the browser tests and the deploy workflow | _Student to fill in_ |

The session-by-session record is in [AI_LOG.md](AI_LOG.md).

### Personal reflection

> **TODO (student):** write 2 to 3 sentences, in your own words, about a bug or design choice you resolved yourself.

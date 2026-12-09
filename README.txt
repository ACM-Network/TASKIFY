TASKIFY
=======
Stack: HTML, CSS, JavaScript, browser localStorage. No framework, build step, or package install required.

RUN IT LOCALLY
1. Open the TASKIFY project folder.
2. Option A — Direct file: Double-click index.html (or open it in any modern browser such as Edge, Chrome, or Firefox).
3. Option B — Local static server (recommended): Serve the project root with any static file server, for example:
   - VS Code Live Server extension ("Open with Live Server" on index.html)
   - Python: python -m http.server 8000 (then open http://localhost:8000)
   - Node.js: npx serve .
4. Click "Add new task", create a test task, and refresh the page to confirm browser localStorage persistence.

DEPLOYING ON VERCEL
- Framework Preset: Other
- Root Directory: . (project root)
- Build Command: (none)
- Output Directory: .

FEATURES
- Responsive premium dashboard
- Total, pending, completed and completion-rate statistics
- Create, edit, delete, complete and reopen tasks
- Work, Study, Personal and Other categories
- Optional descriptions and due dates
- Search, category filter, Today/Pending/Completed views
- Saves tasks in this browser with localStorage

LIMITATIONS
This is a front-end starter: no login, server, cloud database or multi-user sync.
Tasks stay in this browser on this device. Clearing browser site data can erase them.
Google Fonts need internet; fallback fonts are used offline.

FILES
index.html = page structure
style.css = design and responsive layout
script.js = task features and browser storage

NEXT
Confirm the lecturer's exact requirements with your team before adding extra features.

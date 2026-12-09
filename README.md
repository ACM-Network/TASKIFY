# TASKIFY

A static personal task management dashboard built with vanilla HTML, CSS, and JavaScript using browser `localStorage` for client-side persistence. No framework, package installation, or build step is required.

## Running Locally

### Option 1: Open directly in a browser
1. Open the `TASKIFY` project folder.
2. Double-click `index.html` (or open it in Chrome, Edge, Firefox, or Safari).

### Option 2: Run with a local static server
Serve the project root with any static HTTP server:

```bash
# Using Python
python -m http.server 8000

# Or using Node.js
npx serve .
```

Then open the local URL shown in your terminal.

To test persistence: click **Add new task**, create a task, and refresh the page.

## Deploying to Vercel

This project can be deployed directly as a static site from the repository root with zero build configuration:

- **Framework Preset:** `Other`
- **Root Directory:** `.` (project root)
- **Build Command:** *(leave empty / none)*
- **Output Directory:** `.`

## Features

- Responsive task dashboard
- Total, pending, completed, and completion-rate statistics
- Create, edit, delete, complete, and reopen tasks
- `Work`, `Study`, `Personal`, and `Other` categories
- Optional descriptions and due dates
- Search, category filter, and `Overview` / `Today` / `Pending` / `Completed` views
- Client-side persistence in the browser via `localStorage` (key: `taskify.tasks.v1`)

## Limitations

- Pure front-end static application: no authentication, backend server, cloud database, or multi-device sync.
- Tasks are stored per browser and origin in `localStorage`; clearing site data removes saved tasks.
- Google Fonts (`DM Sans` and `Manrope`) require internet access; system fallback fonts are used offline.

## Project Files

- `index.html` — Page structure and modals
- `style.css` — Styling and responsive layout
- `script.js` — Task logic, filtering, and `localStorage` persistence
- `README.md` / `README.txt` — Setup and deployment instructions
- `.gitignore` — Git ignore rules for OS, editor, and local environment files

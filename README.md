# 📊 BigQuery Release Notes Viewer

> A sleek, dark-themed Flask web app that fetches the latest **Google Cloud BigQuery Release Notes** from the official Atom feed and presents them in a beautiful, interactive UI — with built-in **Tweet / X sharing** for any update.

![Python](https://img.shields.io/badge/Python-3.10%2B-blue?style=flat-square&logo=python)
![Flask](https://img.shields.io/badge/Flask-3.x-black?style=flat-square&logo=flask)
![Vanilla JS](https://img.shields.io/badge/JavaScript-ES2022-yellow?style=flat-square&logo=javascript)
![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)

---

## ✨ Features

- 🔄 **Live Feed** — Fetches the official BigQuery Atom XML feed on demand
- 🃏 **Rich Cards** — Each release note rendered with full HTML content (lists, links, code)
- 📖 **Expand / Collapse** — Cards start collapsed; expand any entry with one click
- 🔃 **Refresh Button** — Animated spinner + live status badge (Live / Fetching / Error)
- 🐦 **Tweet / X Integration** — Select any update and compose a pre-filled tweet with a character counter
- 🌙 **Premium Dark UI** — Glassmorphism cards, ambient orbs, smooth micro-animations
- 🛡️ **Error Handling** — Graceful 502/500 responses with user-friendly error states

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Python 3.10+, Flask 3.x, `requests`, `xml.etree.ElementTree` |
| Frontend | Vanilla HTML5, CSS3 (custom properties, CSS Grid), ES2022 JavaScript |
| Feed Source | [Google Cloud BigQuery Atom Feed](https://docs.cloud.google.com/feeds/bigquery-release-notes.xml) |
| Sharing | Twitter / X Web Intent API |

---

## 📁 Project Structure

```
bq-releases-notes/
├── app.py               # Flask server — feed fetcher, XML parser, REST API
├── requirements.txt     # Python dependencies
├── .gitignore           # Git exclusions
├── README.md            # This file
├── templates/
│   └── index.html       # Main HTML template (Jinja2)
└── static/
    ├── style.css        # Dark theme styles, animations, responsive layout
    └── app.js           # Frontend logic — fetch, render, tweet modal
```

---

## 🚀 Getting Started

### Prerequisites

- Python **3.10** or higher
- `pip` package manager

### 1. Clone the repository

```bash
git clone https://github.com/fren43051/fren43051-event-talks-app.git
cd fren43051-event-talks-app
```

### 2. Create a virtual environment *(recommended)*

```bash
python -m venv .venv

# Windows
.venv\Scripts\activate

# macOS / Linux
source .venv/bin/activate
```

### 3. Install dependencies

```bash
pip install -r requirements.txt
```

### 4. Run the app

```bash
python app.py
```

### 5. Open in your browser

```
http://localhost:5000
```

---

## 📡 API Reference

### `GET /`
Returns the main HTML page.

**Response:** `text/html` — the full UI

---

### `GET /api/releases`
Fetches and parses the BigQuery release notes feed.

**Response — Success (`200 OK`)**
```json
{
  "ok": true,
  "entries": [
    {
      "id": "tag:cloud.google.com,2026:bigquery/release-notes/...",
      "title": "June 10, 2026",
      "updated": "2026-06-10T00:00:00+00:00",
      "link": "https://cloud.google.com/bigquery/docs/release-notes#june_10_2026",
      "content_html": "<p>Added support for...</p>",
      "plain_summary": "Added support for... (max 280 chars, HTML-stripped)"
    }
  ]
}
```

**Response — Feed unreachable (`502 Bad Gateway`)**
```json
{
  "ok": false,
  "error": "HTTPSConnectionPool(...): Read timed out."
}
```

**Response — Malformed XML (`500 Internal Server Error`)**
```json
{
  "ok": false,
  "error": "XML parse error: ..."
}
```

---

## 🐦 Tweet / X Flow

1. Click **"Tweet this"** on any release note card
2. A modal opens with:
   - A preview of the selected entry
   - An editable tweet draft pre-filled with: `{title} – {link} #BigQuery #GoogleCloud #GCP`
   - A live **280-character counter** (turns yellow < 30 chars, red if over limit)
3. Edit the tweet as desired
4. Click **"Post on X / Twitter"** — opens `twitter.com/intent/tweet` in a new tab

---

## 🏗️ Architecture

```
Browser ──── GET / ────────────────► Flask :5000
        ◄─── index.html ────────────

Browser ──── GET /api/releases ────► Flask :5000
                                          │
                                          ▼
                                     Google Cloud
                              (Atom XML feed ~500KB)
                                          │
                                     parse_feed()
                                     clean_html()
                                          │
        ◄─── JSON entries ─────────────────

Browser ──── twitter.com/intent/tweet?text=... (new tab)
```

The app follows a **Backend-for-Frontend (BFF)** pattern — the browser never directly calls Google Cloud. Flask acts as a proxy that transforms XML → JSON, handles errors, and avoids CORS issues.

---

## 🔧 Configuration

| Constant | File | Line | Default |
|----------|------|------|---------|
| `FEED_URL` | `app.py` | 11 | BigQuery Atom Feed URL |
| Request `timeout` | `app.py` | 73 | `15` seconds |
| Server port | `app.py` | 84 | `5000` |
| Tweet hashtags | `app.js` | 165 | `#BigQuery #GoogleCloud #GCP` |
| Max tweet length | `app.js` | 166 | `280` characters |

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Commit your changes: `git commit -m 'Add my feature'`
4. Push to the branch: `git push origin feature/my-feature`
5. Open a Pull Request

---

## 📄 License

This project is open source and available under the [MIT License](LICENSE).

---

*Data sourced from the [Google Cloud BigQuery Release Notes](https://cloud.google.com/bigquery/docs/release-notes) official feed.*

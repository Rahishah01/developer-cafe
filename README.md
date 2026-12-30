# Developer Café ☕

**Find it. Install it. Learn it.**

A beginner-friendly platform for discovering developer tools, finding official setup resources, and organizing the journey from installation to a successful first run.

Built by [Rahi Shah](https://github.com/Rahishah01) · Computer Science, University of Illinois Chicago

> **Project status:** Working MVP / portfolio project

[Product Requirements Document](PRD.md) · [Features](#features) · [Getting started](#getting-started)

## Why Developer Café?

Getting started with a programming language or development tool can feel unnecessarily complicated. Beginners often switch between download pages, documentation, tutorials, and troubleshooting guides without knowing which resources to trust or how to confirm their installation works.

Developer Café brings those starting points together in one searchable library. The goal is to help learners spend less time figuring out where to start and more time building.

## From Ruby Café to Developer Café

The idea began as **Ruby Café**, a command-line project for UIC's CS 341 Programming Languages course. The original prototype used Ruby classes, blocks, and dynamic methods to help users explore Python, Ruby, Git, and Visual Studio Code.

I expanded the concept into a language-neutral web application, turning a four-tool terminal catalog into a larger product with platform-specific guidance, interactive checklists, and a feedback-driven catalog expansion workflow.

## Features

| Feature | What it does |
| --- | --- |
| Searchable tool catalog | Discover tools by name or category. The initial web catalog includes 12 tools. |
| Tool details | Find descriptions, downloads, documentation, tutorials, verification commands, and common pitfalls. |
| OS-specific setup | Explore setup instructions for Windows, macOS, and Linux. |
| Learning paths | Follow four curated starter paths that group related tools. |
| Setup Tray | Save tools and track installed, learned, and verified steps. |
| Request a tool | Search for a missing tool and submit a request after Google sign-in. |
| Owner review | Review pending requests, approve or decline them, and manage catalog expansion. |
| AI-assisted expansion | Use Gemini to generate structured tool information and setup guides when an owner approves a request. |
| Visitor tracking | Collect basic visit and device/browser activity for product analysis. |

Developer Café is a **resource and setup guide**, not an automatic software installer. Users run installation and verification commands themselves. AI-generated entries should be checked against official documentation.

## How it works

### Learner journey

1. Search the catalog or select a learning path.
2. Open a tool to find setup steps for your operating system.
3. Save the tool to your Setup Tray.
4. Install it using its documented instructions.
5. Run the verification command and mark your progress.
6. If a tool is missing, sign in and request it.

### Catalog expansion

```mermaid
flowchart LR
    A[Search for a tool] --> B{Found?}
    B -->|Yes| C[Explore setup guide]
    B -->|No| D[Sign in with Google]
    D --> E[Submit request]
    E --> F[Owner review]
    F -->|Approve| G[Gemini generates tool entry]
    G --> H[Validate and save]
    H --> I[Tool appears in catalog]
    F -->|Decline| J[Request declined]
```

The AI assists with catalog content; it does not independently control which requests get approved.

## Technology

| Layer | Technology |
| --- | --- |
| Web application | Django 5.1, Python |
| Interface | Django templates, HTML, CSS, JavaScript |
| Data | Django ORM, SQLite for the initial local prototype; PostgreSQL-compatible dependencies for the deployment branch |
| Authentication | Firebase / Google Sign-In, server-side identity-token verification |
| AI | Google Gemini API |
| Version control | Git and GitHub |
| Original prototype | Ruby CLI |

The application uses Django for its web interface, backend logic, and database models. The setup below targets the Django deployment branch.

## Getting started

### Prerequisites

- Python 3.11 or compatible with the project's Django version
- Git
- A Firebase project with Google sign-in enabled for authenticated features
- A Gemini API key and compatible model for AI-assisted catalog expansion

### Run locally

Clone the repository:

```bash
git clone https://github.com/Rahishah01/developer-cafe.git
cd developer-cafe
```

Use the branch containing the current Django deployment code (the last recorded development branch was `vercel-deployment`).

Create a virtual environment:

```bash
python -m venv .venv
```

Activate it on Windows PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
```

Or on macOS/Linux:

```bash
source .venv/bin/activate
```

Install dependencies:

```bash
python -m pip install -r requirements.txt
```

### Environment configuration

Set the environment variables required by your branch. Keep local secrets in a git-ignored `.env` file if your settings load it, or configure them in your shell or hosting provider.

| Variable | Purpose |
| --- | --- |
| `DJANGO_SECRET_KEY` | Django application secret; use a unique value outside development. |
| `DJANGO_DEBUG` | Development debug mode; disable in production. |
| `FIREBASE_PROJECT_ID` | Firebase project used to verify sign-in tokens. |
| `OWNER_EMAIL` | Verified Google account authorized to review requests. |
| `GEMINI_API_KEY` | Server-side API key for AI-assisted catalog generation. |
| `GEMINI_MODEL` | Compatible model identifier for the configured Gemini API. |
| `DATABASE_URL` | Database connection URL if supported by the branch's database settings. |

Provide the Firebase web configuration expected by `firebase-applet-config.json` and authorize the local and hosted domains in Firebase. Never commit private service account keys, API secrets, or database credentials.

Apply migrations, populate the catalog, and start the development server:

```bash
python manage.py migrate
python manage.py seed_catalog
python manage.py check
python manage.py runserver
```

Open [http://127.0.0.1:8000](http://127.0.0.1:8000).

Run the Django tests where available:

```bash
python manage.py test catalog
```

> Production hosting requires branch-specific configuration, a persistent database, and a security review; the Django development server is not intended for production.

## Project structure

```text
developer-cafe/
├── catalog/                  # Catalog, setup guides, requests and tray
│   ├── management/commands/  # Seed catalog command
│   ├── migrations/           # Database migrations
│   ├── static/               # CSS, JavaScript and images
│   ├── templates/            # Django page templates
│   ├── models.py
│   ├── views.py
│   ├── urls.py
│   ├── firebase_auth.py      # Firebase token verification (deployment branch)
│   └── tool_ai.py            # AI generation (deployment branch)
├── developer_cafe/           # Django settings and routing
├── manage.py
├── requirements.txt
├── README.md
└── PRD.md
```

## Product roadmap

- [x] Build a searchable web catalog from the Ruby CLI concept.
- [x] Add operating-system-specific guides, learning paths, and the Setup Tray.
- [x] Add Google sign-in and owner-controlled tool requests.
- [x] Introduce AI-assisted catalog generation.
- [ ] Add a dedicated human preview/edit step before publishing AI-generated content.
- [ ] Audit links and setup instructions for accuracy.
- [ ] Validate the experience with beginner users and measure setup friction.
- [ ] Confirm deployment reliability and strengthen privacy, authentication, and database operations.

## Product thinking

The product decisions behind Developer Café are documented in the [PRD](PRD.md), including the problem statement, user segments, MVP scope, user stories, success metrics, risks, and future improvements.

This project is an exploration of how product management, software development, and AI can work together to reduce friction in developer onboarding.

---

**Created by Rahi Shah** · University of Illinois Chicago

# PET — Plan, Execute & Track: Implementation Plan

A full-stack productivity tracker for developers and students. Built with React + Vite, Tailwind CSS, Framer Motion, Three.js, Supabase, and Gemini AI.

---

## User Review Required

> [!IMPORTANT]
> Before execution begins, please confirm the following configuration values. I'll prompt for these at specific steps if not provided upfront:
> - **Supabase Project URL** and **Anon Key** (from your Supabase dashboard)
> - **Google Gemini API Key** (from Google AI Studio)
> - **GitHub Personal Access Token** (optional, for higher API rate limits on public repo fetching)
> - **Vercel deployment** will be configured but the actual `vercel deploy` command is optional — you can deploy manually.

> [!WARNING]
> This is a **large-scale project** (~50+ files). Execution will be done sequentially across 6 phases. Each phase will be clearly marked. Expect the full build to take several autonomous steps.

---

## Open Questions

> [!IMPORTANT]
> **Design Theme**: I'll implement a **dark mode glassmorphism** aesthetic (deep navy/slate backgrounds, purple-to-blue gradients, frosted glass cards). Please confirm if you'd prefer a different color direction.

> [!IMPORTANT]
> **Three.js Mascot**: I'll render a **low-poly robot fox** as the AI companion on the dashboard. It will respond to mouse movement via head tracking and animate on task completion. Confirm or suggest an alternative (robot, owl, astronaut, etc.).

> [!IMPORTANT]
> **Gemini Model**: I'll use `gemini-2.0-flash` for all AI features (fast, cost-effective on free tier). Confirm if you'd prefer a different model like `gemini-2.5-pro`.

---

## Proposed Changes

### Phase 1 — Project Scaffold & Configuration

#### [NEW] Project root (Vite + React)
- Run `npm create vite@latest . -- --template react` inside `c:\Users\Venkatesh\Desktop\PET`
- Install all dependencies in one pass

**Dependencies to install:**
```
# Core
react-router-dom framer-motion

# Styling
tailwindcss @tailwindcss/vite autoprefixer
lucide-react clsx

# 3D
three @react-three/fiber @react-three/drei

# Supabase
@supabase/supabase-js

# Gemini AI
@google/genai

# Charts
recharts

# Rich Text Editor
@tiptap/react @tiptap/pm @tiptap/starter-kit

# Drag & Drop (Kanban)
@dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities
```

#### [NEW] `vite.config.js` — Vite + Tailwind v4 plugin
#### [NEW] `tailwind.config.js` — Custom theme (dark mode, custom colors, animations)
#### [NEW] `src/index.css` — Global styles, custom fonts (Inter from Google Fonts), CSS variables

---

### Phase 2 — Database & Backend Setup

#### [NEW] `schema.sql`
Complete Supabase PostgreSQL schema with Row Level Security (RLS) policies:

```sql
-- profiles, coding_problems, courses, projects,
-- project_tasks, roadmaps tables
-- + RLS policies for authenticated users only
-- + triggers for auto-creating profile on signup
```

#### [NEW] `src/lib/supabase.js`
- Supabase client singleton with env vars
- Auth helper functions

#### [NEW] `src/lib/gemini.js`
- Gemini API client using `@google/genai`
- Reusable `generateContent()` wrapper
- Context-aware system prompt builder

#### [NEW] `.env.example`
```
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
VITE_GEMINI_API_KEY=
VITE_GITHUB_TOKEN=   # optional
```

---

### Phase 3 — Authentication

#### [NEW] `src/App.jsx` — Root with router, auth provider, theme
#### [NEW] `src/contexts/AuthContext.jsx` — Supabase auth state management
#### [NEW] `src/pages/LoginPage.jsx`
- Full-screen animated login with hero visual
- "Sign in with Google" button via Supabase OAuth
- Animated background (CSS gradient mesh)

#### [NEW] `src/components/layout/ProtectedRoute.jsx`
- Redirect unauthenticated users to `/login`
- Show loading spinner during auth check

---

### Phase 4 — Shell Layout & Navigation

#### [NEW] `src/components/layout/AppLayout.jsx`
- Responsive sidebar + main content area
- Sidebar collapse on mobile

#### [NEW] `src/components/layout/Sidebar.jsx`
- Logo + nav items with animated active indicator
- User avatar + sign-out button at bottom
- Nav items: Dashboard, Problems, Courses, Projects, Roadmaps

#### [NEW] `src/components/layout/TopBar.jsx`
- Page title, breadcrumbs, quick-action button

#### [NEW] `src/components/ui/` — Shared UI primitives
- `Button.jsx`, `Modal.jsx`, `Badge.jsx`, `Card.jsx`
- `LoadingSpinner.jsx`, `EmptyState.jsx`, `ProgressBar.jsx`
- `CircularProgress.jsx` (for courses)
- `Tooltip.jsx`, `Dropdown.jsx`

---

### Phase 5 — Core Feature Modules

#### Dashboard (`src/pages/DashboardPage.jsx`)
- Today's AI-recommended problem (fetched from Gemini on load)
- Upcoming course deadlines widget
- Today's roadmap task widget
- Recent activity feed
- Stats overview cards (total problems, active courses, projects)

#### [NEW] `src/components/three/PetMascot.jsx`
- React Three Fiber canvas with low-poly animated mascot
- Mouse tracking (raycaster for head rotation)
- Idle float animation (useFrame loop)
- Celebration animation trigger (prop-based)
- Mounted in dashboard corner

#### Problems (`src/pages/ProblemsPage.jsx`)
- Full problem table with filter/sort by difficulty, status, tags
- Add/Edit problem modal form
- `src/components/problems/ProblemForm.jsx`
- `src/components/problems/ProblemTable.jsx`

#### [NEW] `src/pages/ProblemsAnalyticsPage.jsx`
- LeetCode-style stats grid (Easy/Medium/Hard solved counts with ring charts)
- Topic distribution pie chart (Recharts)
- Streak calendar heatmap (simple CSS grid)
- AI Daily Recommendation card + chat input

#### Courses (`src/pages/CoursesPage.jsx`)
- Course cards grid with circular progress
- Add course modal
- Sub-deadlines list per course
- 48-hour deadline warning badge
- `src/components/courses/CourseCard.jsx`
- `src/components/courses/CourseForm.jsx`

#### Projects (`src/pages/ProjectsPage.jsx`)
- GitHub username input → fetches public repos via REST API
- Manual project add form
- Projects grid view
- `src/pages/ProjectDetailPage.jsx` — Kanban board + notes + progress

#### [NEW] `src/components/projects/KanbanBoard.jsx`
- `@dnd-kit` drag-and-drop between Todo/In Progress/Done columns
- Task cards with edit/delete

#### [NEW] `src/components/projects/RichTextEditor.jsx`
- TipTap-based rich text editor for project notes

#### Roadmaps (`src/pages/RoadmapsPage.jsx`)
- URL paste or text/JSON upload
- AI scheduling form (hours/day input)
- Gemini API call to generate daily chunks

#### [NEW] `src/components/roadmap/RoadmapTree.jsx`
- Vertical interactive node tree
- Checkable nodes with progress tracking
- Visual connection lines between nodes
- Framer Motion expand/collapse animations

---

### Phase 6 — Global AI Chatbot

#### [NEW] `src/components/ai/GlobalChatbot.jsx`
- Floating button (bottom-right, always visible)
- Slide-up chat drawer with conversation history
- Context-aware system prompt: passes user stats into Gemini
- Markdown rendering for AI responses
- Typing indicator animation

#### [NEW] `src/hooks/useUserContext.js`
- Fetches aggregate user stats (problem count, active courses, etc.)
- Used to build AI system prompt

---

### Phase 7 — Polish & Deployment Config

#### [NEW] `src/components/ui/DeadlineWarning.jsx` — 48-hr deadline toast/badge
#### [NEW] `src/hooks/useSupabase.js` — Generic data fetch/mutation hooks
#### [NEW] `vercel.json` — SPA routing config for Vercel

---

## File Tree Overview

```
PET/
├── public/
├── src/
│   ├── assets/
│   ├── components/
│   │   ├── ai/          # GlobalChatbot
│   │   ├── courses/     # CourseCard, CourseForm
│   │   ├── layout/      # AppLayout, Sidebar, TopBar, ProtectedRoute
│   │   ├── problems/    # ProblemForm, ProblemTable
│   │   ├── projects/    # KanbanBoard, RichTextEditor
│   │   ├── roadmap/     # RoadmapTree
│   │   ├── three/       # PetMascot
│   │   └── ui/          # Shared primitives
│   ├── contexts/        # AuthContext
│   ├── hooks/           # useSupabase, useUserContext
│   ├── lib/             # supabase.js, gemini.js
│   ├── pages/           # All page components
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
├── schema.sql
├── .env.example
├── vercel.json
├── vite.config.js
└── tailwind.config.js
```

---

## Verification Plan

### Automated Tests
- None (will be added post-MVP) — focus is on functional delivery

### Manual Verification (per phase)
1. **Phase 1**: `npm run dev` runs without errors, Tailwind classes apply correctly
2. **Phase 3**: Google OAuth redirect works, protected route redirects unauthenticated users
3. **Phase 4**: Sidebar navigation switches between all pages
4. **Phase 5**: CRUD operations persist to Supabase, Recharts render, Kanban drag-drop works
5. **Phase 6**: Gemini API responds in chatbot, context is injected in system prompt
6. **Phase 7**: Three.js mascot renders and tracks mouse; `vercel.json` enables SPA routing

---

## Estimated File Count
~55 files across all phases.

> Approve this plan to begin execution. I will create a `task.md` checklist and start Phase 1 immediately upon approval.

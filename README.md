# P.W.N.L Madurangana — AI / ML & Game Development Portfolio

A personal portfolio website showcasing projects, skills, certificates, and awards across **Artificial Intelligence / Machine Learning**, **Game Development**, and **University** coursework.

Built with vanilla HTML, CSS, and JavaScript, enhanced with interactive Canvas/SVG animations and a **Supabase**-powered Admin Dashboard for managing projects and certificates directly from the browser.

---

## Features

- **Single-Page Navigation:** Smooth hash-based page switching (`Home`, `About`, `Skills`, `Projects`, `Certificates`, `Contact`).
- **Dynamic Animated Backgrounds:** Custom Canvas animations tailored to each project tab:
  - **AI & ML:** Animated neural network, binary rain, and an interactive inline SVG coding robot.
  - **Game Development:** Endless pixel-art runner game with parallax mountains, jumping hero, coins, and score/level HUD.
  - **University:** Floating code and math symbols.
- **Built-in Admin Panel (Supabase):**
  - Log in securely with Supabase Auth.
  - Add, edit, and delete **Projects** (`AI & ML`, `Game Development`, `University`) and **Certificates / Awards** (`Certificate`, `Anthropic`, `Award`).
  - Upload project screenshots, certificate images, or PDF files (up to 10MB) directly to Supabase Storage.
- **Responsive & Accessible:**
  - Works on desktop and mobile screens.
  - Respects `prefers-reduced-motion` settings to disable animations automatically.
  - Built-in Lightbox for viewing project and certificate images in full screen.

---

## Tech Stack

- **Frontend:** HTML5, CSS3, Vanilla JavaScript (ES6+)
- **Backend / Database:** [Supabase](https://supabase.com/) (PostgreSQL, Row Level Security, Storage, Authentication)
- **Typography:** Google Fonts (`Space Grotesk`, `Inter`)
- **Animations:** HTML5 Canvas API & CSS Keyframes / Inline SVG

---

## Project Structure

```text
├── index.html          # Main structure, sections, SVG robot, and admin modals
├── style.css           # Theme colors, layout, cards, lightbox, and admin styles
├── animations.css      # Keyframe animations, transitions, and hover effects
├── script.js           # Page/tab navigation, image lightbox, and PDF/certificate rendering
├── admin.js            # Supabase auth, CRUD operations, and file uploads
├── animations.js       # Canvas background scenes (AI, Game, University)
├── config.js           # Supabase project URL and anon key configuration
├── supabase-setup.sql  # Database schema, storage bucket, and RLS policies
├── images/             # Static portfolio images & backgrounds
└── certificates/       # Static certificate images & PDFs
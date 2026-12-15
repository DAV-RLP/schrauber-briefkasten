# Schrauber-Briefkasten (climbing gym feedback box)

Goal: anonymous online feedback form for our climbing gym. Answers readable only by logged-in staff (route setters).
Owner wants to LEARN while building: go step by step, explain what and why before doing it.

## Stack
- Static page `index.html` (German UI), later hosted on GitHub Pages
- Supabase (EU/Frankfurt, free plan), project URL in `keys.env`
- Supabase JS client from esm.sh, writes with the publishable key

## Files
- `index.html`   full feedback form, inserts one row into `public.feedback`
- `auswertung.html`   staff page: Supabase email/password login, then averages + distribution per question,
  favorite routes, all answers, route filter. Visitor text is rendered with textContent only (no innerHTML, XSS)
- `tools/serve.mjs`   local test server on http://127.0.0.1:8080, serves ONLY index.html + auswertung.html
  (the browser pane blocks network for file:// pages). Launch config in `.claude/` (gitignored)
- `tools/check.mjs`   security self-check (`node tools/check.mjs`, Node 18+). All 7 checks passed on 2026-12-15
- `keys.env`   SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY (public by design)
- `secrets.env`   SUPABASE_SECRET_KEY (never print it, never put it in index.html, gitignored)

## Database (done)
Table `public.feedback`: id, created_at, clip_safety, clip_safety_reason, clip_safety_route, moves_doable, height_cm,
enough_routes, comfort_grade, grades_accurate, satisfaction, favorite_route_name, favorite_route_setter,
favorite_route_hold_color, favorite_route_anchor_no. Scale answers are integer 1..5, text columns have length checks.
RLS on: anon + authenticated may INSERT, only authenticated may SELECT, no update/delete.
Auth: sign-ups OFF, anonymous sign-ins OFF. Staff accounts are created by hand in the dashboard (Auto Confirm User).

## Steps
1. Project  done
2. Table  done
3. Policies  done
4. Form  done, live test submit OK on 2026-12-15
5. Publish on GitHub Pages  done: public repo github.com/DAV-RLP/schrauber-briefkasten, Pages from main / root,
   live at https://dav-rlp.github.io/schrauber-briefkasten/ (never upload keys.env / secrets.env)
6. Staff login + results page  done (auswertung.html), tested locally on 2026-12-15 with sample rows
   (Claude does not type passwords: the owner logs in during tests)
7. Mail notification on new feedback (idea: DB trigger + pg_net + Brevo/Resend, no own domain yet; very little feedback expected)

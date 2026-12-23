## Changelog

All notable changes to GFTV Shortlinks are documented in this file. Dates are displayed in AEST (UTC+10).

Versions follow date-based release codes in the format `YYYY.MM.DD`. If multiple releases occur on the same day, a lowercase letter suffix is appended (e.g. `2026.04.12-a`, `2026.04.12-b`).

---

#### [2026.12.24](https://github.com/augy-studios/gftv-redirects-portal/compare/2026.12.14...2026.12.24)

> 24 December 2026

**Liquid Glass**

- The navigation bar, phone menu, update bar, toasts and dialogs became liquid glass (`docs/liquid-glass-spec.md`); content cards became plain surfaces
- Added a Graphics setting (High or Low) to the Appearance dialog; Low, reduced transparency and forced colours keep the frosted look
- Bumped the service worker `VERSION` to v23

---

#### [2026.12.14](https://github.com/augy-studios/gftv-redirects-portal/compare/2026.12.07...2026.12.14)

> 14 December 2026

**Softer Home Page Yellow, with Photos from Past Meets**

- Soften the home page's hero and closing bands in Hellotheme light from the brand yellow `#fedc00`, which glared across a whole band, to a soft butter `#fff4bf` (`--hero-band`), with `--hero-band-muted` darkened to `#6a5a00` to keep its contrast. Nothing else in the theme changes
- Fill the empty lower part of the hero with a slowly sliding row of photos from past GFTV meets (the gallery on hello.globalfurry.tv), as small framed cards with their captions, and a link to HelloSpot. The row sits inside the sticky hero, so it stays in view while the 3D card turns, stops on hover and stands still with reduced motion
- Self-host the photos as 400px WebP copies in `images/meets/` (about 220 KB in all) and precache them in the service worker
- Make the shapes floating down the home page solid, glossy 3D objects, as in the OneLink hero: chain links, stars, hearts, balls, rings, pills and faceted gems in GFTV red, yellow, green and blue (`MeshStandardMaterial`, with a warm sky light, a key light and a cool rim light), instead of faint flat discs, rings and cubes in the theme's colours. On phones they peek in from the sides, clear of the text. The `--scene-shape-opacity` token is gone
- Retake the manifest screenshots of the home page
- Bump the service worker `VERSION` to v22

---

#### [2026.12.07](https://github.com/augy-studios/gftv-redirects-portal/compare/2026.12.06...2026.12.07)

> 7 December 2026

**Navigation Bar Title Without the Pulsing Dot**

- Remove the animated pulsing dot before "GFTV Link Shortener" in the navigation bar on all pages, with its `.brand-dot` style and the `pulse` keyframes
- Bump the service worker `VERSION` to v19

---

#### [2026.12.06](https://github.com/augy-studios/gftv-redirects-portal/compare/2026.04.17...2026.12.06)

> 6 December 2026

**Home Page Redesign with 3D, Hellotheme by Default**

- Make Hellotheme the default colour theme. Classic used to be saved on every first visit whether or not it was picked, so a stored Classic is moved to Hellotheme once (flag `gftv-gftvlinks.defaultThemeSwitched`); a Classic picked after that is kept
- Redesign the home page: a split hero on a theme-coloured band, a tabbed demo card (Short link / QR code) overlapping its lower edge, feature cards with small previews, a stats row with icons, a closing call to action and a two-row footer
- The demo card's QR code tab draws its QR code the same way as the dashboard (black on white, high error correction, GFTV logo in the middle), through a shared `drawQrWithLogo()` that the dashboard's QR image now uses too
- Add a 3D link card to the hero (Three.js, vendored in `vendor/`): its front shows a long address, and it turns over to the short gftv.asia link and its QR code once it reaches the middle of the screen. While it turns, the hero holds still (`position: sticky` on `.home-hero-inner`, with the scroll room added by `.home-hero::after`; both sized by `home-scene.js`), so the card stays in full view below the navigation bar, then the page scrolls on. Nothing pins when the scene is off
- Add faint 3D shapes (chain links, rings, discs, cubes) floating below the hero, with depth parallax as the page scrolls
- Follow the colour theme and mode in the band, the 3D card and the shapes; add `--hero-band`, `--hero-band-text`, `--hero-band-muted` and `--scene-shape-opacity` tokens to all four theme blocks
- Replace the 3D card with a still card when reduced motion is on or WebGL is unavailable
- Draw the page edge to edge on phones (`viewport-fit=cover`), as the GFTV hellosite does, so the banner, navigation bar and content keep clear of a landscape notch. The official banner keeps its slim 6px padding in phone browsers, where some report a top safe-area inset without drawing under the status bar, and adds the safe-area top padding from `gftv-official.md` only in the installed app (`display-mode: standalone` or `fullscreen`)
- Fix sideways scrolling on narrow phones, caused by the feature card grid not shrinking below its content
- Fix the sticky navigation bar sitting partly off the top of the screen on narrow phones once scrolled (a side effect of the sideways overflow)
- Precache the 3D scene and Three.js in the service worker (`VERSION` v17)

---

#### [2026.04.17](https://github.com/augy-studios/gftv-redirects-portal/compare/2026.04.15...2026.04.17)

> 17 April 2026

**Logout All Devices Now Includes Current Device**

- Update **Logout All Sessions** behaviour: logging out of all devices now also terminates the current session and signs the user out on this device, instead of preserving it
- Update Danger Zone description text and confirmation modal to clearly state that this device will also be signed out
- Update README, release notes, and documentation to reflect the new behaviour

---

#### [2026.04.15](https://github.com/augy-studios/gftv-redirects-portal/compare/2026.04.14...2026.04.15)

> 15 April 2026

**Directory Search & Filter Enhancements**

- Refactor Directory page to load all links once and apply filtering and sorting client-side, so controls respond instantly without extra API round-trips
- Replace the single search-type dropdown with four independent controls matching the My Links page:
  - **Keyword search**: matches slug, destination URL, display name, and username simultaneously
  - **Tag filter**: narrows results to links carrying a specific tag
  - **Status filter**: show All, Active, or Inactive links
  - **Sort order**: sort by Date Created or Most Visits

---

#### [2026.04.14](https://github.com/augy-studios/gftv-redirects-portal/compare/2026.04.13...2026.04.14)

> 14 April 2026

**Legal Pages, Navigation & Admin Improvements**

- Add **Terms of Use** and **Privacy Policy** legal pages, linked from the portal footer
- Fix footer links to correctly point to the Terms of Use and Privacy Policy pages
- Fix feedback button URL for improved navigation
- Allow `guide.gftv.asia` as a valid short link destination URL (previously blocked as a `gftv.asia` subdomain)
- Add complete database schema SQL script (`supabase/gftvlinks_db_schema.sql`) covering all platform tables, indexes, and triggers
- Fix: when an admin adds a pre-approval for an email address that already belongs to an existing approved user, immediately set `user_id` and `activated_at` on the new record rather than leaving it in a pending/unlinked state

---

#### [2026.04.13](https://github.com/augy-studios/gftv-redirects-portal/compare/2026.04.12...2026.04.13)

> 13 April 2026

**Analytics, Public API & Dashboard Enhancements**

- Add **link analytics modal**: per-link analytics accessible from the My Links dashboard, showing device type breakdown (Desktop, Tablet, Mobile, Others), a 7-day click trend chart, an hour-of-day traffic heatmap, and a full link history log
- Add **device type tracking** on link visits: the `record_link_visit` RPC now accepts a `device_type` parameter; existing visits default to `Others`
- Add **link history log**: auto-recorded event trail for each link (creation, status changes, ownership transfers) via a database trigger (`trg_link_history`)
- Add **analytics CSV export**: export the full all-time daily click history for any link as a CSV from the analytics modal
- Add **Public API v1**: REST API for programmatic link access, authenticated via `Authorization: ApiKey <key>`:
  - `GET /api/v1/links`: list your links, filterable by slug or tag with pagination
  - `POST /api/v1/links`: create a new short link
  - `GET /api/v1/links/:slug`: retrieve any link by slug
  - `PUT /api/v1/links/:slug`: update your link's destination, active status, or tags
- Add **API Integration page**: generate and manage a personal API key from the portal sidebar; available to Editors and Admins
- Add **My Links search and filters**: filter by keyword, tag, or active/inactive status; sort by date created or total visit count
- Add **My Links CSV export**: download your link list (or any filtered subset) as a CSV file including slug, destination, active status, visits, tags, and creation date
- Fix `visited_at` column naming in link visits migration
- Fix API key display field layout on small screens

---

#### [2026.04.12](https://github.com/augy-studios/gftv-redirects-portal/compare/2026.04.11...2026.04.12)

> 12 April 2026

**Documentation & Stability**

- Add comprehensive GitBook documentation for [guide.gftv.asia](https://guide.gftv.asia), covering all user roles, features, and admin workflows
- Improve TOTP verification tolerance by adding a time-window buffer to account for clock skew between the server and authenticator apps
- Allow the previous TOTP cycle during both login verification and 2FA setup confirmation
- Merge pre-approved users feature from `claude/add-preapproved-users-W7O6b`

---

#### [2026.04.11](https://github.com/augy-studios/gftv-redirects-portal/compare/2026.04.10...2026.04.11)

> 11 April 2026

**Security, QR Codes & Link Ownership**

- Add **Two-Factor Authentication (2FA)** with TOTP support: users can enable/disable 2FA from their Profile page using any standards-compliant authenticator app
- Add **2FA backup codes**: 8 one-time recovery codes issued on 2FA setup, downloadable as `gftvlinks-backup-codes.txt`; regeneratable at any time (password required)
- Add **trusted device** support: users can skip the 2FA prompt on trusted devices for up to 30 days
- Add **Logout All Sessions**: invalidate every active session across all devices from the Profile page
- Add server-side **password entropy validation** using `fast-password-entropy` to enforce genuinely strong passwords
- Add **QR code generation** for short links: generates a composite PNG (QR + printed URL) downloadable or shareable natively on mobile; available in both the public Directory and the My Links dashboard
- Switch QR code rendering to **QRious** library for improved browser compatibility
- Add **ownership transfer**: editors can hand off a link to another user from the link edit panel
- Add **ownership requests**: users can formally request ownership of a link they do not own; owners can approve or deny from the Ownership Requests page
- Auto-lowercase tag input in real time as the user types
- Validate email format during registration
- Refactor table cell styles for improved layout and readability across Directory and Dashboard views
- Replace GoatCounter analytics with **Supabase-native link visit tracking** via `record_link_visit` RPC

---

#### [2026.04.10](https://github.com/augy-studios/gftv-redirects-portal/compare/2026.04.09...2026.04.10)

> 10 April 2026

**User Roles, Homepage & Admin Improvements**

- Add **Editor / Viewer role system**: Viewers can browse the Directory but cannot create links; Editors have full link management capabilities
- Add **public homepage** with hero section, feature highlights, animated typing effect, and live platform statistics (total links, total redirects, total users)
- Add **profile view tracking**: logged-in users can see a list of recent viewers of their profile
- Add **admin Manage Short Link modal**: admins can edit the slug, destination URL, active status, and tags of any link on the platform, and delete links if needed
- Add **Edit button in Directory** for admin users, providing one-click access to the link management modal from the public listing
- Refactor admin user management panel with a unified modal interface for editing users
- Replace the admin Actions column with a consolidated Edit modal

---

#### [2026.04.09](https://github.com/augy-studios/gftv-redirects-portal/compare/initial...2026.04.09)

> 9 April 2026

**Platform Launch**

- Launch **gftv.asia** as the official link shortener for GFTV (Global Furry Television)
- **Short link creation**: editors can create custom slug links pointing to any external URL; slugs are alphanumeric (hyphens/underscores allowed) up to 60 characters
- **Public Directory**: browse all active links on the platform, searchable by keyword, tag, or username
- **Link tags**: label links with up to 5 tags for organisation and discovery
- **Link analytics**: cumulative access count tracked and displayed per link on the Dashboard and Directory
- **Edge Runtime redirect handler**: short link redirects served via Vercel Edge for globally distributed, low-latency performance; deactivated links fall back to the GFTV blog
- **Admin panel**: manage users (approve, reset password, change role, delete) and platform links
- **User profile modal**: public profile pages showing role badge, avatar, display name, link stats, and optional social links (Twitter/X, YouTube, Twitch, etc.)
- **Social links display** on user profiles
- **7 colour themes**: users can personalise their interface via the built-in theme selector
- **PWA support**: installable on mobile and desktop with offline capability via service worker
- **Invite-only registration**: new accounts are Pending until an Admin approves them
- Standardised API response helpers (`ok`, `err`, `parseBody`) across all serverless routes
- Restrict destination URLs from pointing back to `gftv.asia` to prevent circular redirects
- All icons and emoji converted to inline SVGs for consistent cross-platform rendering
- Remove `/r/` prefix requirement from short link paths

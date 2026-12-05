# The Project Courtyard — 3D portfolio

**Live:** https://titechinc.com/tamim

An interactive 3D portfolio. Each skill is an island on a lake: Web Design, Graphic Design, SEO, Video Editing and Thumbnails. Hover over an island's pin to preview its projects, or click it to open the full list. Each project opens into a photo grid with a lightbox.

## Features
- Three.js (r170) scene with real-time water reflections, day and night modes, rain and storm, and an HDRI sky
- Animated life around the lake: people, cars, deer, cows, crocodiles and birds, with distance-based animation LOD
- Kampung houses, shophouses, towers and a fun park, all built procedurally in code
- Drone View: a scripted flight around the lake
- Pin hover previews that place themselves over open water, so they never cover a building
- Loading screen with a live percentage
- Performance: static meshes are merged by material (draw calls cut from ~915 to ~400) and the resolution adapts on low-end devices
- PHP + MariaDB backend (`api.php`) with an admin panel (`/admin/`) to add islands, roads and projects

## Tech
Three.js · JavaScript (ES modules) · PHP 8 · MariaDB/MySQL · HTML/CSS

## Run it yourself
1. Copy the files to PHP 8.1+ hosting that has MySQL or MariaDB.
2. Copy `config.example.php` to `config.php` and fill in the database details and an admin password.
3. Open the site. `api.php` creates its tables on the first run.

See `START-HERE.txt` for the full setup steps (in Bangla).

`3d/` holds the 3D site. `2d.html`, `map.js` and `nature.js` are the earlier 2D map version.

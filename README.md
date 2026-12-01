# PNC Robot Lab

A browser app for teaching coding. Students drag and snap blocks to program a robot on a grid, press **Run**, and watch the robot carry out their program. The JavaScript and Python tabs show the real code their blocks turn into.

## Features

- **11 levels** that build up one idea at a time: sequences, turning, loops, finding patterns, picking up gems, pick-and-place delivery, sensors with `if/else`, `repeat until`, chained decisions in a maze, combining it all, and functions and variables. The last one is a Free Play sandbox.
- **Robot simulation** on a canvas, with walls, a goal flag, gems, boxes and delivery pads, plus animated moves and crash feedback.
- **Run, Step, Stop and Reset**, with a speed slider. Step mode highlights each block as it runs.
- **Code view** in JavaScript and Python, generated live from the blocks.
- **Stars** for short solutions, block limits on some levels, and hints.
- **English and Bahasa Melayu**, switchable from the top bar.
- **Progress and programs are saved** in the browser (localStorage). Levels unlock in order; ticking "Teacher mode" on the level list unlocks them all.
- **Class progress for teachers**: students type their name and class, and each result is sent to a Google Sheet the teacher owns. `teacher.html` shows a live grid of every student and level. Setup steps are in [teacher-setup/README.md](teacher-setup/README.md).
- **Works offline**: Blockly is bundled in `vendor/`, so nothing is fetched from the internet.

## Run it

It is a static site with no build step. Serve the folder with any web server:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. Because the scripts are loaded relative to the page, any static host works too (GitHub Pages, Netlify, a school server).

## Project layout

| Path | What it holds |
| --- | --- |
| `index.html` | Page structure and script loading |
| `css/style.css` | Styles, including light and dark themes |
| `js/i18n.js` | UI text in English and Bahasa Melayu |
| `js/levels.js` | Level maps, goals, hints and toolboxes |
| `js/blocks.js` | Custom robot blocks and their JavaScript/Python generators |
| `js/sim.js` | Grid world rules and canvas drawing |
| `js/app.js` | Level menu, Blockly workspace, program runner, saving |
| `js/config.js` | Class settings: the progress sheet URL |
| `js/tracker.js` | Student name and progress reporting |
| `teacher.html`, `js/teacher.js` | Teacher progress dashboard |
| `teacher-setup/` | Google Apps Script for the progress sheet, and setup steps |
| `vendor/blockly/` | Blockly 11.2.1 (Apache License 2.0) |

## Adding a level

Add an object to `window.LEVELS` in `js/levels.js`. Maps use `#` for walls, `.` for floor, `R` for the robot, `G` for the flag, `*` for gems, `B` for boxes and `P` for pads. The win condition comes from the map: reach the flag if there is one, collect every gem, and put every box on a pad. `toolbox` lists the block names offered (see `ENTRY` in `js/blocks.js`), or `'full'` gives every category.

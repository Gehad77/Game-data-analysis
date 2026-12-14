# Data Detective · visual system

The four supplied strips contain three references each. Numbering runs left to right within each strip. This is a design contract for the full game. The first delivery covers the opening, desk and financial report. Later tools are specified here for consistency.

## 1 · Case opening
- Left / teal clue panels. Keep the active objective in view. Group unlocked exhibits by source, use small status labels and allow opening one item without losing context.
- Middle / classified reader. A narrow navigation rail, readable 60-character lines and a secondary metadata column frame each confidential letter. Provide previous, skip and replay controls. Reveal one scene at a time.
- Right / hospital exterior. Establish Evergreen with original layered architecture, lit windows, cool evening haze and a warm entrance. Keep dialogue in live text outside the illustration. Change the framing and document heading with each scene.

## 2 · Investigator’s office
- Left / physical board. Cards have a source ID, title and annotation. Pinning adds a draggable card. Connections carry editable labels and separate text states for unresolved, supported and contradicted claims.
- Middle / monitors. Translate the desk into a fixed case header, tool rail, large work surface and contextual inspector. Keep progress visible when switching tools. Use light and shadow around the desk, never over working text.
- Right / digital network. Use React Flow with pan, zoom, keyboard selection and a list alternative. Selecting an edge opens its provenance. Color distinguishes connection states alongside words and line patterns. Linking two items proves nothing.

## 3 · Analysis
- Left / database client. SQL uses a collapsible schema tree, Monaco buffer, resizable results and a history drawer. Run with Ctrl or Cmd + Enter. Display duration, truncation and returned rows. Keep the statement after errors.
- Middle / analytic plots. Python pairs numbered notebook cells with inline outputs. Wide screens can dock charts beside code. Every chart includes axis units, a text summary and a data table. Expose run, interrupt and kernel restart independently.
- Right / minimal query view. Use one high-contrast run action and restrained color around the active buffer. Align numbers to the right, pin headings, scroll results locally and keep export near the result count. Reserve gradients for the surrounding canvas.

## 4 · Interviews
- Left / illustrated exchange. Show the speaker and their exact statement. An evidence receipt links to a saved transcript. Presenting an exhibit opens a source picker.
- Middle / reverse angle. Use original portraits in low directional light, switching focus with the speaker. Preserve a stable text position. Avoid implying guilt through lighting.
- Right / monochrome room. Dim inactive subjects. Show unlocked questions, previous statements and contradictions in a separate rail. No countdown for reading. On phones put the transcript before the question list.

## Shared rules
Canvas #0B0F17, raised surfaces #151B26, lines #343748, primary #8B5CF6, focus #A78BFA, text #F8FAFC, dim #BCC5D6. Green #22C55E confirms saves, amber #F59E0B flags unresolved evidence, red #EF4444 signals failure. Always pair status with text. Use sans-serif 16/24 for reading, 28–40px bold headings and 12px tracked monospace for dates and IDs. Tabular figures, EGP in headers. Use 4/8/16/24/32px spacing and 8px controls. Maintain visible keyboard focus and 44px action targets.

Use shared scene, rail, document, inspector and action components. Below 900px stack panels in reading order, keep grids scrollable, and wrap navigation. Mirror logical spacing for Arabic while preserving LTR code and numbers. Limit entry motion to 350ms and respect reduced motion. Sound is optional and off by default. Never include future evidence in hidden client state.

Only original drawings, licensed icons and system typography ship. The supplied reference images remain outside the application. Record source and license before adding third-party art.

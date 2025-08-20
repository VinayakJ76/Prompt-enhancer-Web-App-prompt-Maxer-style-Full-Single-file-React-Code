# Prompt-enhancer-Web-App-prompt-Maxer-style-Full-Single-file-React-Code
Single-file React app that works like PromptMaxer (prompt builder + optimizer, presets, save/share, token estimate, dark mode, export).

How to run it locally:

Create a fresh React project (Vite or CRA).

Replace App.jsx with the canvas code.

Ensure Tailwind is enabled (or keep it as-is; styles are embedded as utility classes so it’ll still look good without Tailwind config).

npm i then npm run dev.

What you get:

Prompt builder (role, audience, tone, style, output format, language, length).

Smart includes (clarifying Qs, constraints, examples, safety, reflection, citations toggle).

Live token estimate (rough).

Preset library + local “Saved” prompts (localStorage).

Shareable links (state stored in URL hash).

Copy & Export to .txt.

Dark / light mode.

Keyboard shortcut: Cmd/Ctrl + Enter to jump to output.

# Agent Playground

An interactive 3D playground that explains how AI agents work. Pick a concept, type something, and watch small robots on a motherboard handle your message: neon cables show who sends what to whom, and spotlights follow whoever is working.

## Concepts

| Group | Lessons |
|---|---|
| Single agent basics | Chatbot or agent, the agent loop, using tools |
| Knowledge | Short-term memory, long-term memory, RAG |
| Multi-agent patterns | Pipeline, supervisor, parallel, debate |
| Reliability | Reflection, guardrails, human approval, when things fail |

Each lesson has a real-life comparison, an experiment, a message log, a short quiz and an optional technical view with code.

Everything runs in the browser on scripted logic. There is no model, no API key and no backend.

## Run it locally

No build step. Serve the folder with any static server:

```bash
npx serve .
# or
python3 -m http.server 8000
```

An internet connection is needed for Three.js and the fonts, which load from a CDN.

## Deploy on Vercel

1. In Vercel, choose **Add New > Project** and import this repository.
2. Set **Framework Preset** to **Other**. Leave the build command and output directory empty.
3. Click **Deploy**. Each push to `main` then deploys again.

## Project structure

| File | What to change there |
|---|---|
| `index.html` | Page layout, colors and styles |
| `lessons.js` | Lesson texts, robots, cables and the logic of each run |
| `world.js` | The 3D scene: room, robots, tools, neon, lights, camera |
| `app.js` | Sidebar, input, message log, quiz, pause and speed |

### Add a lesson

Add an object to `LESSONS` in `lessons.js`:

- `nodes`: the agents (`bot`) and tools (`obj`) on stage
- `wires`: the cables between them, such as `in-agent agent-calc agent-out` (`in` and `out` are the user's screen)
- `run(q, o, c)`: the flow, using `c.send(from, to, text)`, `c.work(id, text)`, `c.ask(id, answer)`, `c.note(text)` and `c.pick([...])`

## Built with

[Three.js](https://threejs.org) and plain JavaScript.

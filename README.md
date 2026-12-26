# Agent Circuit

An interactive 3D playground that explains how AI agents work. Pick a concept, type something, and watch small robots on a motherboard handle your message: neon cables show who sends what to whom, and spotlights follow whoever is working.

## Concepts

| Group                | Lessons                                                                                                                   |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Single agent basics  | Chatbot or agent, the agent loop, planning, using tools, tool design and structured output, MCP, when not to use an agent |
| Knowledge            | Short-term memory, long-term memory, RAG, context engineering                                                             |
| Multi-agent patterns | Pipeline, routing, supervisor, parallel, debate                                                                           |
| Reliability          | Reflection, guardrails, prompt injection, human approval, when things fail                                                |
| In production        | Evaluation, tracing and debugging, cost, speed and stopping                                                               |

Each lesson has a real-life comparison, an experiment, a message log, a short quiz and an optional technical view with code.

Everything runs in the browser on scripted logic. There is no model, no API key and no backend.

## Run it locally

You need Node.js 22.13 or newer.

```bash
npm install
npm run dev
```

| Command           | What it does                                     |
| ----------------- | ------------------------------------------------ |
| `npm run dev`     | Starts a local server that reloads when you save |
| `npm run build`   | Checks the types and builds the site into `dist` |
| `npm run preview` | Serves the built site                            |
| `npm test`        | Plays every lesson with every example and option |
| `npm run check`   | Types, lint, formatting and tests                |
| `npm run format`  | Formats all files                                |

An internet connection is needed for the fonts, which load from Google Fonts.

## Deploy on Vercel

1. In Vercel, choose **Add New > Project** and import this repository.
2. Click **Deploy**. `vercel.json` already selects Vite, so there is nothing to set. Each push to `main` then deploys again.

## Project structure

| Path                        | What to change there                                                            |
| --------------------------- | ------------------------------------------------------------------------------- |
| `index.html`, `src/styles/` | Page layout, colors and styles                                                  |
| `src/lessons/`              | One file per lesson: texts, robots, cables and the logic of its run             |
| `src/world/`                | The 3D scene: `room`, `robots`, `tools`, `cables`, `neon`, and speech `bubbles` |
| `src/app/`                  | Sidebar, input, message log, quiz, pause and speed                              |
| `src/types.ts`              | The types they share                                                            |
| `tests/`                    | Tests for the lessons and their small tools                                     |

### Add a lesson

Copy a file in `src/lessons/`, change it, and add it to the list in `src/lessons/index.ts`. The main fields are:

- `nodes`: the agents (`bot`) and tools (`tool`) on stage
- `wires`: the cables between them, such as `['in-agent', 'agent-calc', 'agent-out']` (`in` and `out` are the user's screen)
- `run(input, option, c)`: the flow, using `c.send(from, to, text)`, `c.work(id, text)`, `c.ask(id, answer)`, `c.note(text)` and `c.pick([...])`

TypeScript reports an error when a cable or message uses an id that is not in `nodes`. The tests pick up new lessons by themselves and check that every message has a cable.

## Built with

[Three.js](https://threejs.org), TypeScript and [Vite](https://vite.dev).

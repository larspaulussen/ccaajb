# Joke reception study (CS4145)

Questionnaire + analysis app for studying how well LLMs predict joke reception.
Zero npm dependencies (Node 18+). AI runner uses only the Python standard library.

## Run

```bash
ADMIN_TOKEN=choose-a-secret node server.js      # http://localhost:3000
```

- Participants: `http://localhost:3000/`
- Analysis: `http://localhost:3000/admin.html` (enter the admin token)
- Responses are appended to `data/responses.jsonl` (git-ignored; set `DATA_DIR` to a persistent disk when deploying).

## Conditions (URL parameters)

| URL | What participants do |
|---|---|
| `/` or `/?c=A` | Rate jokes for themselves (ground truth) |
| `/?c=B0` | Predict an audience's ratings, no examples (human zero-shot) |
| `/?c=B1` | Same, after seeing example jokes with real average ratings (human few-shot) |
| add `&aud=young-nl` | Pick the audience profile (default: random) |
| add `&pid=XYZ` | Store an external ID (e.g. Prolific `PROLIFIC_PID`) |

## Customize (no code changes needed)

- `config/study.json`: title, consent/debrief text, contact, background (facet) questions, rating items, joke types, jokes per participant, attention check, audience profiles, conditions, AI system prompt.
  - Item `type`: `scale` (min/max/labels), `choice`, `select`, `text`. `modes`: `rate` and/or `predict` decides where an item appears. `required` overrides the default.
  - The AI prompt's JSON format and scales are generated from the `predict` scale items, so editing items updates the prompts too.
- `config/jokes.json`: `id`, `type` (must match a joke type), `format`, `text`, `role`.
  - `test`: shown to participants and given to the AI.
  - `example`: few-shot examples, never rated as test jokes. Needs `humanMean: {funniness, offensiveness}`. Fill it from the analysis page after collecting ground truth.
  - The shipped jokes are placeholders: replace them.

## AI conditions

```bash
export ANTHROPIC_API_KEY=...        # or OPENAI_API_KEY for OpenAI-compatible endpoints
python ai/run_llm.py --provider anthropic --model MODEL_ID --condition zero
python ai/run_llm.py --provider anthropic --model MODEL_ID --condition few
# open models, e.g. Gemma via Ollama:
python ai/run_llm.py --provider openai --base-url http://localhost:11434/v1 --model gemma2 --condition few
```

Results go to `data/ai_results.jsonl` (raw output, parsed ratings, refusal flag). The analysis page compares each model/condition with the human mean per joke (MAE, Pearson r, refusal rate, per joke type).

## Workflow

1. Replace placeholder jokes and review `study.json`; get ethics approval.
2. Collect condition A. Download the ratings CSV from the analysis page.
3. Copy example jokes' human means into `config/jokes.json`.
4. Run AI zero-/few-shot (and optionally B0/B1 with humans).
5. Analyse on `/admin.html` or from the CSV / JSONL files.

## Notes

- Needs a running Node process, so GitHub Pages alone will not work. Render, Fly.io, Railway or a university VM do. For a quick pilot, use a tunnel (e.g. `cloudflared`).
- Set `ADMIN_TOKEN`. Participant data are anonymous by design; do not log IPs.
- Analysis page averages predictions across audiences; extend `admin.js` if you need per-audience ground truth.

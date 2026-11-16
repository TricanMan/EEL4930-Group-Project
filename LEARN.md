# Coach prompt and session experiments

The human runs real experiments; development uses mocked CLI responses only.

```sh
uv run python full_game.py --team0 LLM --team1 Calculator --model haiku --prompt v2 --session-mode game --effort high --jobs 2 --n 6 --target 5 --out outputs_dev/v11/haiku_game
```

`--prompt v2` is the default: a static RULES briefing and a STATE with a field
sketch, tactical summary and exact legal options rounded to whole percentages.
`--prompt v1` retains the original prompt text. Movement, parser, probabilities
and game rules are unchanged. Base offense rows assume the other receiver stays;
joint collision overrides remain explicit. Best throws are ranked by completion
probability among forward throws, with all scoring options also included.

`--session-mode turn` (default) starts a fresh call each decision with RULES and
STATE. Cached responses are keyed by model, effort, prompt version and text.
`--session-mode game` starts an independent session in each worker game, sends
RULES at startup and STATE thereafter, and gives point feedback without lessons.
Both support `--jobs`. `--session-mode run` uses one sequential session across
all games, including point feedback and end-of-game lessons. `--learn` aliases
run mode; its jobs setting is ignored. Session modes require exactly one LLM.
`--session-id` supplies an initial UUID only for run mode.

`--effort low|medium|high` adds that flag to every CLI call, including feedback.
Omitting it leaves the CLI default. The first session call uses `--session-id`;
subsequent calls use `--resume` and the returned identity. Startup includes a
one-game or many-game preamble, RULES and any accumulated lessons. Recovery
retries once, then attempts a fresh UUID with RULES and lessons restored. Failed
recovery uses Scripted for a decision and starts clean on the next message.

Run metadata and games record session mode, effort and prompt version. Game and
run modes write learning_metrics.json/.csv and learning_curve.png/.pdf, as well
as per-game metrics, session IDs, failures, resets and call events. Calls include
feedback, lessons and retries; decisions count only live decisions. Curves are
descriptive, and resets are marked in red. Seeds and first possession vary across
games, so these curves alone do not establish learning. Renderers accept the
additive metadata without changes.

Mock tests cover prompt rendering, session startup/resume/recovery, effort,
three complete two-point games and two spawned game workers. Saved v9 Haiku
states are rendered under outputs_dev/v11/prompt_samples (gitignored).

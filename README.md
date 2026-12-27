---
title: InstantVideo
emoji: 🎬
colorFrom: indigo
colorTo: purple
sdk: docker
app_port: 7860
---

# InstantVideo

A small Streamlit app for finding visual evidence in short videos. Upload an MP4, ask a question in English or French, and click any cited time to see the supporting frame. The ten annotated examples also work without a key.

## Architecture

![InstantVideo architecture: inputs, preparation, inference, response, and evaluation](figures/InstantVideo_Architecture.png)

The pipeline has four stages. The figure's labels are in French.

1. **Inputs.** An MP4 clip under two minutes and a question in English or French.
2. **Preparation.** The app samples 4 or 12 frames, numbers them, and packs them into labeled 2 × 2 image grids. The grids and the question text form one request.
3. **Inference.** The request goes to Qwen 3.8 27B through the Groq API, which replies in JSON. A request that was already processed comes from the cache instead and makes no API call.
4. **Response.** Validation turns the frame IDs the model cites into timestamps in seconds and rejects IDs that don't exist. The summary shows the cited moments and their frames.

The evaluation track (bottom of the figure) runs the same pipeline over the 10 annotated test clips in the CSV. It compares 4 frames with 12 and measures localization, false alarms, response time and token use.

## Run locally

Use 64-bit Python 3.12. No GPU, Node.js or external FFmpeg installation is needed.

1. Copy `.env.example` to `.env` and set `GROQ_API_KEY` to your own key from [Groq](https://console.groq.com/keys). Leave it blank for reference mode.
2. From the project folder, run:

```sh
python -m venv .venv
# Windows (cmd):        .venv\Scripts\activate
# Windows (PowerShell): .\.venv\Scripts\Activate.ps1
# macOS / Linux:        source .venv/bin/activate
python -m pip install -r requirements.txt
python -m streamlit run app.py
```

3. Open [localhost:8501](http://localhost:8501). Stop with Ctrl+C. Restart after editing `.env`. Environment variables take precedence over the file.

The defaults in the included configuration are

```dotenv
GROQ_API_KEY=
GROQ_MODEL=qwen/qwen3.8-27b
```

Never commit a populated `.env` or paste a key into the question field. The interface receives only a configured flag. That flag does not establish that the key or selected model is available. [Vision input guide](https://console.groq.com/docs/vision) · [account limits](https://console.groq.com/settings/organization/limits).

## Demonstration

- **Workspace.** Choose a sample or drag in a file. Use an MP4 under 120 seconds, at most 50 MB and up to 4K. A browser-compatible H.264 MP4 is recommended. Audio is ignored during analysis.
- **Ask.** Try “When do flames rise above the rim of the wok?” or “Que fait le cuisinier ?”. Press Enter or click Analyze video. Shift+Enter starts a new line. Choose four frames, twelve, or Compare. A comparison makes two separate requests unless results are cached.
- **Check.** Select a timestamp or a frame thumbnail to seek to it. The evidence is a set of sampled moments. Events can occur between frames. Use the clock icon to revisit answers for the current clip. Export JSON before switching clips.
- **Without Groq.** Select Sample videos → The yawning cat → Compare → View reference answer. Frames 6 and 7 land at 8.8 and 10.4 seconds. Four frames miss the target interval. This demonstration comes from annotations. It produces no model predictions, times or tokens. Upload and frame inspection work offline once installed. A new question needs a key. With a key present, the connection button can also switch the workspace to reference mode.
- **Negative examples.** The train doors in V08 never open. The musician in V09 keeps his hat on. A model citation on either original question is a false alarm.

## Reproduce the course experiment

In **Experiments**, review the locally computed coverage, then use **Run 20 tests** and confirm. The app sends only the original French question, notebook prompt and labeled image grids. The benchmark uses a separate prompt from free-form chat, where the model also provides a direct answer. Keep the tab connected. Pause takes effect between requests. Export CSV after the run. The export includes all 20 combinations. Empty prediction fields mean a trial has not completed.

Each variant samples the displayed frame at the middle of each equal time interval. PyAV records the actual frame start time. The program labels the frames in order and creates one or three 2 × 2 JPEG grids. The prompt and temperature are fixed and the order alternates between clips. Scoring uses the eight positive examples and two negatives separately.

![Sampling example on V04, the yawning cat: 4 frames miss the annotated interval, 12 frames catch it](figures/InstantVideo_Exemple_V04.png)

The figure shows why the number of frames matters, using clip V04 (19.2 s). The question asks when the cat has its eyes closed and its mouth wide open, and the annotated interval is 8.5 to 10.8 s.

- **4 frames (1 grid)** sample 2.4, 7.2, 12 and 16.8 s. None of them falls inside the interval. At 7.2 s the cat's eyes are still open, and by 12 s its mouth is closed, so the model has no evidence to cite.
- **12 frames (3 grids)** sample every 1.6 s. Frames 6 (8.8 s) and 7 (10.4 s) fall inside the interval, and the expected answer cites those two IDs.

| Measure | Rule |
|---|---|
| Coverage | One or more sampled times inside the annotated interval, start included and end excluded |
| Localization | The earliest cited time is inside the interval |
| False alarm | Any cited frame on a negative question |
| Response time | Median of preparation plus successful API time, excluding backoff and network time between the browser and app |
| Token use | Mean total tokens reported per completed request |

The included sampler reaches 6/8 with four frames and 8/8 with twelve. These figures measure sampling coverage. Inspect model outputs separately. Compare summaries manually with the French reference summaries in the CSV.

## Data, safety and cost

Videos go to the Streamlit server for processing. Groq receives the question and sampled grids for live requests. Only use clips you can share. Workspace uploads and responses stay in server session memory. A clip change clears visible history. Clear the session response cache through the history dialog. Downloaded JSON contains the question, cited times and response.

Public benchmark requests are cached separately in `.results/`, one JSON file per request. Restarting the experiment after a refresh reuses matching saved results and their original measurements. Only predefined benchmark requests are saved to disk. Delete this folder with the app stopped to force new benchmark calls. Export your CSV before closing a hosted session because hosted storage may reset.

The app rejects invalid MP4s, missing summaries and invalid frame IDs. Empty evidence suppresses unsupported answers. When Groq returns 429, short waits trigger up to three retries. Longer waits are reported to the user. Resume after the indicated delay. No fixed free allowance is assumed.

## Deployment

For a [Hugging Face Docker Space](https://huggingface.co/docs/hub/spaces-sdks-docker), upload the contents of this folder at the repository root, including the README front matter, Dockerfile, .streamlit, examples and ui. Omit `.env`, .venv, tests and .results. Add GROQ_API_KEY as a Space secret. The container starts on port 7860. Keep the Space private or limit access during the class demo. Visitors with access can spend the configured account quota, including the batch runner. This prototype has no authentication or per-user billing limits.

## Tests and files

```sh
python -m pip install pytest
python -m pytest -q
```

The tests use a mock HTTP transport. No key is required. They check all ten clips, coverage, both guardrails, reference separation, retry handling and cache reuse.

- `app.py` connects Streamlit session state to the interface.
- `engine.py` handles sampling, evidence validation, inference, caching and scoring.
- `ui/` contains the Streamlit component in plain JavaScript and CSS.
- `examples/` includes ten silent clips, the original CSV, English sample text and credits. Run `python make_index.py` after changing the sample data.
- `figures/` holds the two README diagrams: the architecture and the V04 sampling example.
- `examples/CREDITS.txt` lists the Wikimedia Commons authors, source links, transformations and individual licenses. Keep these credits with the clips. The grid method draws on [IG-VLM](https://arxiv.org/abs/2403.18406).

# Free open-source model for Portfolio OS (optional)

Portfolio OS works without any model — the built-in parser handles resume and LinkedIn
import. A model helps with unusually formatted documents and enables full "Improve" rewrites.
Whatever the model returns is still checked against the person's own text, so it can't add
made-up numbers, employers or skills.

## Option A — on your own computer (simplest, free)

1. Install Ollama from https://ollama.com and run `ollama pull qwen2.5:3b`.
2. In `.env`:
   ```
   LLM_BASE_URL="http://localhost:11434/v1"
   LLM_MODEL="qwen2.5:3b"
   ```
3. Restart `npm run dev`.

## Option B — free hosting on Hugging Face Spaces

1. Create a Space at https://huggingface.co/new-space → SDK **Docker** → hardware **CPU basic (free)**.
2. Upload this folder's `Dockerfile` to the Space. It builds and downloads the model (a few minutes).
3. In `.env`:
   ```
   LLM_BASE_URL="https://<your-user>-<space-name>.hf.space/v1"
   LLM_MODEL="qwen2.5:3b"
   ```

Things to know:
- Free CPU Spaces are slow (roughly 20–60 s per resume) and sleep when idle; the first request
  after a sleep takes longer. The app falls back to the built-in parser if the model times out.
- A public Space can be called by anyone who finds the URL. Make the Space private and set
  `LLM_API_KEY` to a Hugging Face access token, or use Option C.

## Option C — free hosted open-source models

Providers such as Groq or OpenRouter host open-source models (Llama, Qwen) with free tiers.
Create a key there and set:
```
LLM_BASE_URL="https://api.groq.com/openai/v1"
LLM_MODEL="llama-3.1-8b-instant"
LLM_API_KEY="<your key>"
```

## Choosing a model

Small instruction models are enough: `qwen2.5:3b` (good at JSON, ~2 GB), `llama3.2:3b`, or
`qwen2.5:7b` if you have ~8 GB RAM to spare.

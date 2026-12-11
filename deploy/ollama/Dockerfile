# Free, open-source model server for Portfolio OS.
# Runs Ollama and pulls a small instruction model on first start.
# Works on a Hugging Face Docker Space (free CPU tier), Render, Fly.io,
# an Oracle Cloud free VM, or any machine with Docker.
FROM ollama/ollama:latest

# Hugging Face Spaces expose port 7860; elsewhere set PORT as needed.
ENV OLLAMA_HOST=0.0.0.0:7860 \
    OLLAMA_MODELS=/home/ollama/models \
    OLLAMA_KEEP_ALIVE=24h \
    MODEL=qwen2.5:3b

RUN useradd -m -u 1000 ollama-user && mkdir -p /home/ollama/models && chown -R 1000 /home/ollama
USER 1000
EXPOSE 7860

ENTRYPOINT ["/bin/sh", "-c", "ollama serve & sleep 5 && ollama pull \"$MODEL\" && wait"]

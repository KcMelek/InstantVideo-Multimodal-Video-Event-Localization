FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 HOME=/home/user
RUN useradd -m -u 1000 user
WORKDIR /home/user/app
COPY requirements.txt .
RUN python -m pip install --no-cache-dir -r requirements.txt && chown user:user /home/user/app
COPY --chown=user:user . .
USER user
EXPOSE 7860
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:7860/_stcore/health',timeout=4)"
CMD ["python","-m","streamlit","run","app.py","--server.address=0.0.0.0","--server.port=7860"]

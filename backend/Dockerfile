# Backend image: FastAPI + SQLite. The database lives on a persistent volume at /data.
FROM python:3.13-slim

# uv installs exactly the versions pinned in uv.lock.
RUN pip install --no-cache-dir uv==0.5.18
ENV UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    UV_PROJECT_ENVIRONMENT=/opt/venv \
    PYTHONUNBUFFERED=1

WORKDIR /app
COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev --no-install-project

COPY . .

ENV PATH="/opt/venv/bin:$PATH" \
    DATABASE_URL=sqlite:////data/app.db \
    UPLOAD_DIR=/data/uploads

EXPOSE 8080
# One worker: SQLite is a single file, so a single process owns it.
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8080", "--workers", "1", "--proxy-headers", "--forwarded-allow-ips", "*"]

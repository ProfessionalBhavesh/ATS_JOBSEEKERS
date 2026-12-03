FROM node:22-bookworm-slim

WORKDIR /app

# Install Python 3 for the persistent ML scoring worker
RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 python3-pip python3-venv \
  && rm -rf /var/lib/apt/lists/*

# Create an isolated Python virtualenv and install CPU-only PyTorch + ML dependencies
RUN python3 -m venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH"
ENV HF_HOME="/app/.cache/huggingface"

COPY server/requirements.txt ./server/requirements.txt
RUN pip install --no-cache-dir --upgrade pip \
  && pip install --no-cache-dir torch --index-url https://download.pytorch.org/whl/cpu \
  && pip install --no-cache-dir -r server/requirements.txt

# Pre-cache all-MiniLM-L6-v2 weights so the worker runs 100% offline at runtime
RUN python -c "from sentence_transformers import SentenceTransformer; SentenceTransformer('sentence-transformers/all-MiniLM-L6-v2')" \
  && chmod -R a+rwX /app/.cache

# Install Node dependencies (frontend build + Express backend)
COPY package.json package-lock.json ./
RUN npm ci

COPY server/package.json server/package-lock.json ./server/
RUN cd server && npm ci

# Copy application source and build the frontend bundle into dist/
COPY . .
ENV VITE_API_ENABLED=true
ENV VITE_API_BASE_PATH=/api
ENV VITE_GITHUB_URL=https://github.com/ProfessionalBhavesh/ATS_JOBSEEKERS
RUN npm run build

# Runtime configuration (override GEMINI_API_KEY / RAPID_API_KEY / LLM_PROVIDER in your host dashboard)
ENV NODE_ENV=production
ENV PORT=3005
ENV PYTHON_BIN=/opt/venv/bin/python
ENV LLM_PROVIDER=gemini

EXPOSE 3005

CMD ["node", "server/index.mjs"]

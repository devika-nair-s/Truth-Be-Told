# ============================================
# Stage 1: Build Frontend
# ============================================
FROM node:20-slim AS frontend-build

WORKDIR /app

# Copy package files and install dependencies
COPY package.json package-lock.json ./
RUN npm ci

# Copy source files and build
COPY client/ ./client/
COPY shared/ ./shared/
COPY vite.config.ts tsconfig.json tailwind.config.ts postcss.config.js components.json ./

# Create empty attached_assets dir (referenced in vite alias but unused)
RUN mkdir -p attached_assets
RUN npm run build

# ============================================
# Stage 2: Production Backend
# ============================================
FROM python:3.11-slim AS production

WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    && rm -rf /var/lib/apt/lists/*

# Copy and install Python dependencies
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

# Copy backend code
COPY backend/ ./backend/

# Copy built frontend from Stage 1
COPY --from=frontend-build /app/dist/public/ ./dist/public/

# Set environment variables
ENV FLASK_ENV=production
ENV PYTHONUNBUFFERED=1
ENV PORT=5001

# Expose port (Render sets PORT dynamically)
EXPOSE $PORT

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:${PORT}/api/stats')" || exit 1

# Start with gunicorn — use shell form so $PORT is expanded at runtime
CMD gunicorn --bind 0.0.0.0:$PORT --workers 2 --timeout 120 --chdir backend app:app

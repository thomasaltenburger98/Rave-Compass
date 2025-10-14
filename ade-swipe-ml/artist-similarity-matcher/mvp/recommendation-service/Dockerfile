FROM python:3.10-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 8002

# Bind to :: for IPv6 support (Railway private networking)
CMD ["sh", "-c", "uvicorn main:app --host 0.0.0.0 --host :: --port ${PORT:-8002} --workers 1"]
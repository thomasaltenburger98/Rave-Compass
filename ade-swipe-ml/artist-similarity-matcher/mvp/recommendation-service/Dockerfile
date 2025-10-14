FROM python:3.10-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 8000

# Bind to :: for IPv6 support (Railway private networking)
CMD ["sh", "-c", "uvicorn main:app --host 0.0.0.0 --host :: --port ${PORT:-8000} --workers 1"]
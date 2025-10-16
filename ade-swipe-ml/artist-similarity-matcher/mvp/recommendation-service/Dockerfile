FROM python:3.10-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install -r requirements.txt

COPY . .

# Create states directory for onboarding session persistence
RUN mkdir -p /app/states

EXPOSE 8002

# Bind to 0.0.0.0 for IPv4/IPv6 dual stack
CMD ["sh", "-c", "uvicorn main:app --host 0.0.0.0 --port ${PORT:-8002} --workers 1"]
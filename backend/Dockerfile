FROM python:3.10-slim

RUN apt-get update && apt-get install -y \
    gdb \
    g++ \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

RUN mkdir -p output

EXPOSE 10000

CMD ["python", "app.py"]

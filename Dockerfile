FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 CITEBODH_DATA=/var/lib/citebodh ANONYMIZED_TELEMETRY=False
WORKDIR /srv/citebodh
RUN apt-get update && apt-get install -y --no-install-recommends tesseract-ocr tesseract-ocr-hin fonts-dejavu-core libgomp1 \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --create-home --uid 10001 student && mkdir -p /var/lib/citebodh && chown student:student /var/lib/citebodh
COPY requirements*.txt ./
RUN python -m pip install --no-cache-dir -r requirements-ai.txt
COPY app app
COPY frontend/dist frontend/dist
COPY examples examples
COPY research research
COPY tests tests
USER student
EXPOSE 8000
CMD ["python", "-m", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]

FROM python:3.13-slim-bookworm

WORKDIR /app
RUN python -m pip install --no-cache-dir pypdf==7.2.0
COPY server.py sensory_brief.py *.html video.mp4 ./
COPY assets/ ./assets/
COPY css/ ./css/
COPY frames/ ./frames/
COPY js/ ./js/

USER 10001:10001
EXPOSE 5500

ENV ATELIER_BIND_HOST=0.0.0.0 PORT=5500
CMD ["python", "-B", "server.py"]

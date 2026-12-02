FROM python:3.13-slim-bookworm

WORKDIR /app
COPY server.py *.html video.mp4 ./
COPY assets/ ./assets/
COPY css/ ./css/
COPY frames/ ./frames/
COPY js/ ./js/

USER 10001:10001
EXPOSE 5500

# Reuse the local server's handler with a container-wide bind address.
CMD ["python", "-B", "-c", "from server import Handler, ThreadingHTTPServer; ThreadingHTTPServer(('0.0.0.0', 5500), Handler).serve_forever()"]

FROM debian:bookworm-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
    curl ca-certificates nodejs npm \
    libgraphite2-3 libfontconfig1 libfreetype6 libharfbuzz0b libicu72 libssl3 zlib1g \
    && rm -rf /var/lib/apt/lists/*

# Install Tectonic (x86_64/aarch64)
ARG TECTONIC_VERSION=0.15.0
RUN curl -fsSL "https://github.com/tectonic-typesetting/tectonic/releases/download/tectonic%40${TECTONIC_VERSION}/tectonic-${TECTONIC_VERSION}-x86_64-unknown-linux-gnu.tar.gz" \
    | tar -xz -C /usr/local/bin \
    && tectonic --version

WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev
COPY server.js ./

RUN useradd -m -u 1001 compiler
USER compiler

EXPOSE 4001
CMD ["node", "server.js"]

FROM debian:bookworm-slim

RUN apt-get update -y && apt-get install -y --no-install-recommends nginx mkcert ca-certificates && rm -rf /var/lib/apt/lists/* /etc/nginx/sites-enabled/default

COPY --chmod=755 conf/ssl.sh /ssl.sh
COPY conf/default.conf /etc/nginx/conf.d/default.conf

ENTRYPOINT [ "/ssl.sh" ]

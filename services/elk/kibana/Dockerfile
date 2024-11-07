FROM docker.elastic.co/kibana/kibana:8.12.2

COPY ./config/kibana.yml /usr/share/kibana/config/kibana.yml

CMD ["/bin/bash", "-c", "export KIBANA_PASSWORD=$(cat /run/secrets/KIBANA_PASSWORD) && exec /usr/local/bin/kibana-docker"]

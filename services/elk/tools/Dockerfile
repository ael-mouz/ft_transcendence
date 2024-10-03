FROM docker.elastic.co/elasticsearch/elasticsearch:8.12.2

COPY ./setup_es_certs.sh ./setup_logs.sh /usr/share/elasticsearch/
COPY ./logs /usr/share/elasticsearch/logs-setup

USER '0'

RUN chmod +x /usr/share/elasticsearch/setup_es_certs.sh

CMD ["/bin/bash", "-c", "./setup_es_certs.sh && exec bash ./setup_logs.sh"]

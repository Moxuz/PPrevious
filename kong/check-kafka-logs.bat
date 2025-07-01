@echo off
echo Checking Kafka logs from the 'kong-logs' topic...
docker exec -it kafka kafka-console-consumer.sh --bootstrap-server localhost:9092 --topic kong-logs --from-beginning

echo.
echo Done! You can also check logs in Kafka UI at http://localhost:8085 
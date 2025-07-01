@echo off
echo Checking service status...

echo Checking Kafka...
docker ps | findstr kafka

echo.
echo Checking Zookeeper...
docker ps | findstr zookeeper

echo.
echo Checking Kong...
docker ps | findstr kong

echo.
echo Checking logger...
docker ps | findstr logger

echo.
echo Checking Kafka UI...
docker ps | findstr kafka_ui

echo.
echo Checking if Kafka topic exists...
docker exec -it kafka kafka-topics.sh --list --zookeeper zookeeper:2181 | findstr kong-logs

echo.
echo Testing logging with Kong...
curl -i http://localhost:8000/test

echo.
echo Checking logger logs...
docker logs logger

echo.
echo Kafka UI is available at: http://localhost:8085
echo.
echo All checks complete! 
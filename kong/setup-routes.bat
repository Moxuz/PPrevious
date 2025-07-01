@echo off
echo Setting up Kong routes...

REM Wait for Kong to be ready
timeout /t 30

REM Auth Service
curl -X POST http://localhost:8001/services ^
  --data "name=auth-service" ^
  --data "url=http://auth-service:5001"

curl -X POST http://localhost:8001/services/auth-service/routes ^
  --data "name=auth-routes" ^
  --data "paths[]=/api/auth" ^
  --data "paths[]=/auth" ^
  --data "strip_path=true"

REM Auth Service CORS Plugin
curl -X POST http://localhost:8001/services/auth-service/plugins ^
  --data "name=cors" ^
  --data "config.origins=*" ^
  --data "config.methods=GET,POST,OPTIONS" ^
  --data "config.headers=Accept,Accept-Version,Content-Length,Content-MD5,Content-Type,Date,apikey,Authorization" ^
  --data "config.exposed_headers=Content-Length,Content-Range" ^
  --data "config.credentials=true" ^
  --data "config.max_age=3600"

REM Auth Service Rate Limiting
curl -X POST http://localhost:8001/services/auth-service/plugins ^
  --data "name=rate-limiting" ^
  --data "config.minute=60" ^
  --data "config.policy=local"

REM Auth Service HTTP Log
curl -X POST http://localhost:8001/services/auth-service/plugins ^
  --data "name=http-log" ^
  --data "config.http_endpoint=http://kafka:9092" ^
  --data "config.method=POST" ^
  --data "config.content_type=application/json" ^
  --data "config.timeout=5000" ^
  --data "config.keepalive=60000" ^
  --data "config.retry_count=3" ^
  --data "config.retry_delay=1" ^
  --data "config.queue_size=10000" ^
  --data "config.flush_timeout=2" ^
  --data "config.headers=Content-Type" ^
  --data "config.custom_fields_by_lua={request_path=\"kong.request.get_path()\", request_method=\"kong.request.get_method()\", response_status=\"kong.response.get_status()\", service_name=\"kong.service.name\", client_ip=\"kong.client.get_ip()\", timestamp=\"ngx.time()\", message=\"Request processed\"}"

REM User Service
curl -X POST http://localhost:8001/services ^
  --data "name=user-service" ^
  --data "url=http://user-service:5002"

curl -X POST http://localhost:8001/services/user-service/routes ^
  --data "name=user-routes" ^
  --data "paths[]=/api/users" ^
  --data "paths[]=/users" ^
  --data "strip_path=true"

REM User Service CORS Plugin
curl -X POST http://localhost:8001/services/user-service/plugins ^
  --data "name=cors" ^
  --data "config.origins=*" ^
  --data "config.methods=GET" ^
  --data "config.headers=Accept,Accept-Version,Content-Length,Content-MD5,Content-Type,Date,apikey,Authorization" ^
  --data "config.exposed_headers=Content-Length,Content-Range" ^
  --data "config.credentials=true" ^
  --data "config.max_age=3600"

REM User Service HTTP Log
curl -X POST http://localhost:8001/services/user-service/plugins ^
  --data "name=http-log" ^
 REM --data "config.http_endpoint=http://kafka:9092" ^
  --data "config.http_endpoint=http://kafka-rest-proxy:8082/topics/kong-logs"
  --data "config.method=POST" ^
  --data "config.content_type=application/json" ^
  --data "config.timeout=5000" ^
  --data "config.keepalive=60000" ^
  --data "config.retry_count=3" ^
  --data "config.retry_delay=1" ^
  --data "config.queue_size=10000" ^
  --data "config.flush_timeout=2" ^
  --data "config.headers=Content-Type" ^
  --data "config.custom_fields_by_lua={request_path=\"kong.request.get_path()\", request_method=\"kong.request.get_method()\", response_status=\"kong.response.get_status()\", service_name=\"kong.service.name\", client_ip=\"kong.client.get_ip()\", timestamp=\"ngx.time()\", message=\"Request processed\"}"

REM Dashboard Service
curl -X POST http://localhost:8001/services ^
  --data "name=dashboard-service" ^
  --data "url=http://dashboard-service:5003"

curl -X POST http://localhost:8001/services/dashboard-service/routes ^
  --data "name=dashboard-routes" ^
  --data "paths[]=/api/dashboard" ^
  --data "paths[]=/dashboard" ^
  --data "strip_path=true"

REM Dashboard Service CORS Plugin
curl -X POST http://localhost:8001/services/dashboard-service/plugins ^
  --data "name=cors" ^
  --data "config.origins=*" ^
  --data "config.methods=GET" ^
  --data "config.headers=Accept,Accept-Version,Content-Length,Content-MD5,Content-Type,Date,apikey,Authorization" ^
  --data "config.exposed_headers=Content-Length,Content-Range" ^
  --data "config.credentials=true" ^
  --data "config.max_age=3600"

REM Dashboard Service HTTP Log
curl -X POST http://localhost:8001/services/dashboard-service/plugins ^
  --data "name=http-log" ^
  --data "config.http_endpoint=http://kafka:9092" ^
  --data "config.method=POST" ^
  --data "config.content_type=application/json" ^
  --data "config.timeout=5000" ^
  --data "config.keepalive=60000" ^
  --data "config.retry_count=3" ^
  --data "config.retry_delay=1" ^
  --data "config.queue_size=10000" ^
  --data "config.flush_timeout=2" ^
  --data "config.headers=Content-Type" ^
  --data "config.custom_fields_by_lua={request_path=\"kong.request.get_path()\", request_method=\"kong.request.get_method()\", response_status=\"kong.response.get_status()\", service_name=\"kong.service.name\", client_ip=\"kong.client.get_ip()\", timestamp=\"ngx.time()\", message=\"Request processed\"}"

REM Client Service
curl -X POST http://localhost:8001/services ^
  --data "name=client-service" ^
  --data "url=http://client-service:5004"

curl -X POST http://localhost:8001/services/client-service/routes ^
  --data "name=client-routes" ^
  --data "paths[]=/api/clients" ^
  --data "paths[]=/clients" ^
  --data "strip_path=true"

REM Client Service CORS Plugin
curl -X POST http://localhost:8001/services/client-service/plugins ^
  --data "name=cors" ^
  --data "config.origins=*" ^
  --data "config.methods=GET,POST,OPTIONS,PUT,DELETE" ^
  --data "config.headers=Accept,Accept-Version,Content-Length,Content-MD5,Content-Type,Date,apikey,Authorization" ^
  --data "config.exposed_headers=Content-Length,Content-Range" ^
  --data "config.credentials=true" ^
  --data "config.max_age=3600"

REM Client Service HTTP Log
curl -X POST http://localhost:8001/services/client-service/plugins ^
  --data "name=http-log" ^
  --data "config.http_endpoint=http://kafka:9092" ^
  --data "config.method=POST" ^
  --data "config.content_type=application/json" ^
  --data "config.timeout=5000" ^
  --data "config.keepalive=60000" ^
  --data "config.retry_count=3" ^
  --data "config.retry_delay=1" ^
  --data "config.queue_size=10000" ^
  --data "config.flush_timeout=2" ^
  --data "config.headers=Content-Type" ^
  --data "config.custom_fields_by_lua={request_path=\"kong.request.get_path()\", request_method=\"kong.request.get_method()\", response_status=\"kong.response.get_status()\", service_name=\"kong.service.name\", client_ip=\"kong.client.get_ip()\", timestamp=\"ngx.time()\", message=\"Request processed\"}"

REM Client Service Rate Limiting
curl -X POST http://localhost:8001/services/client-service/plugins ^
  --data "name=rate-limiting" ^
  --data "config.minute=60" ^
  --data "config.policy=local"

echo Routes setup completed!
pause 
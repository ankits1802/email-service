@echo off
REM Batch script to start the full stack for email-service

REM 1. Start Docker Desktop
start "Docker Desktop" "C:\Program Files\Docker\Docker\Docker Desktop.exe"
REM Wait for Docker to initialize
ping -n 10 127.0.0.1 >nul

REM 2. Start infrastructure
cd /d d:\email-service
docker-compose up -d postgres redis rabbitmq

REM 3. Run migration
cd /d d:\email-service\services\api-gateway
call npm install
call npm run typeorm migration:run

REM 4. Start backend
cd /d d:\email-service
start cmd /k "npm run dev:api"

REM 5. Start frontend
cd /d d:\email-service\frontend
call npm install
start cmd /k "npm run dev"

REM 6. Open browser to frontend
start "" "http://localhost:3001"

echo All services started. Test Google login in your browser!
pause
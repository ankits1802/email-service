# PowerShell script to start the full stack for email-service

# 1. Start Docker Desktop (if not running)
Write-Host "Starting Docker Desktop..."
Start-Process -FilePath "C:\Program Files\Docker\Docker\Docker Desktop.exe"
Start-Sleep -Seconds 10 # Wait for Docker to initialize

# 2. Start infrastructure
Write-Host "Starting infrastructure containers..."
cd "d:\email-service"
docker-compose up -d postgres redis rabbitmq

# 3. Run migration
Write-Host "Running migrations..."
cd "d:\email-service\services\api-gateway"
npm install
npm run typeorm migration:run

# 4. Start backend
Write-Host "Starting backend API..."
cd "d:\email-service"
Start-Process powershell -ArgumentList '-NoExit', '-Command', 'cd d:\email-service; npm run dev:api'

# 5. Start frontend
Write-Host "Starting frontend..."
cd "d:\email-service\frontend"
Start-Process powershell -ArgumentList '-NoExit', '-Command', 'cd d:\email-service\frontend; npm install; npm run dev'

# 6. Open browser to frontend
Write-Host "Opening browser to http://localhost:3001 ..."
Start-Process "http://localhost:3001"

Write-Host "All services started. Test Google login in your browser!"
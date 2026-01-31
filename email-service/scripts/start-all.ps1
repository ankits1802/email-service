param(
	[string]$RepoPath = "d:\Projects\email-service"
)

# PowerShell script to start the full stack for email-service

Write-Host "Starting Docker Desktop..."
if (-not (Get-Process -Name "Docker Desktop" -ErrorAction SilentlyContinue)) {
	Start-Process -FilePath "C:\Program Files\Docker\Docker\Docker Desktop.exe" | Out-Null
	Start-Sleep -Seconds 20
}

Write-Host "Starting infrastructure containers..."
Push-Location $RepoPath
docker-compose up -d postgres redis rabbitmq

Write-Host "Running API migrations..."
Push-Location (Join-Path $RepoPath "services\api-gateway")
npm install
npm run typeorm migration:run
Pop-Location

Write-Host "Starting backend API..."
Start-Process powershell -ArgumentList '-NoExit', '-Command', "cd $RepoPath/services/api-gateway; npm run dev" | Out-Null

Write-Host "Starting email processor..."
Start-Process powershell -ArgumentList '-NoExit', '-Command', "cd $RepoPath/services/email-processor; npm install; npm run dev" | Out-Null

Write-Host "Starting AI summarizer..."
Start-Process powershell -ArgumentList '-NoExit', '-Command', "cd $RepoPath/services/ai-summarizer; npm install; npm run dev" | Out-Null

Write-Host "Starting WhatsApp service..."
Start-Process powershell -ArgumentList '-NoExit', '-Command', "cd $RepoPath/services/whatsapp-service; npm install; npm run dev" | Out-Null

Write-Host "Starting Telegram service..."
Start-Process powershell -ArgumentList '-NoExit', '-Command', "cd $RepoPath/services/telegram-service; npm install; npm run dev" | Out-Null

Write-Host "Starting frontend..."
Start-Process powershell -ArgumentList '-NoExit', '-Command', "cd $RepoPath/frontend; npm install; npm run dev" | Out-Null
Pop-Location

Write-Host "Opening browser to http://localhost:3001 ..."
Start-Process "http://localhost:3001"

Write-Host "All services started (dev mode). Test Google login in your browser!"
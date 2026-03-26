# SafeSpace Project - Setup and Run Script
# Run this in PowerShell from the project root: .\setup-and-run.ps1

$ErrorActionPreference = "Stop"
$BackendPath = "Development\Backend"
$FrontendPath = "frontend"

Write-Host "`n=== SafeSpace Project Setup ===" -ForegroundColor Cyan

# --- Backend (Django) ---
Write-Host "`n[1/5] Setting up Backend (Django)..." -ForegroundColor Yellow
Set-Location $BackendPath

# Create virtual environment if it doesn't exist
if (-not (Test-Path "venv")) {
    Write-Host "Creating Python virtual environment..."
    python -m venv venv
}

# Activate venv and install dependencies
Write-Host "Installing Python dependencies..."
& ".\venv\Scripts\Activate.ps1"
pip install -r requirements.txt --quiet

# Create .env from example if missing
if (-not (Test-Path ".env")) {
    Copy-Item ".env.example" ".env"
    Write-Host "Created .env from .env.example" -ForegroundColor Green
}

# Run migrations
Write-Host "Running Django migrations..."
python manage.py migrate --noinput

Set-Location "..\.."
Write-Host "Backend setup complete." -ForegroundColor Green

# --- Frontend (React/Vite) ---
Write-Host "`n[2/5] Setting up Frontend (React)..." -ForegroundColor Yellow
Set-Location $FrontendPath
npm install
Set-Location ".."
Write-Host "Frontend setup complete." -ForegroundColor Green

Write-Host "`n=== Setup complete! ===" -ForegroundColor Green
Write-Host @"

To RUN the project, open THREE terminals:

Terminal 1 - Backend (Django):
  cd "Development\Backend"
  .\venv\Scripts\Activate.ps1
  python manage.py runserver

Terminal 2 - Frontend (React):
  cd frontend
  npm run dev

Terminal 3 - PeerJS Server (for video/audio calls):
  cd frontend
  npx peerjs --port 9000

Then open: http://localhost:5173 (frontend) and API at http://localhost:8000

"@ -ForegroundColor White

# Run Django backend only
# Usage: .\run-backend.ps1
$BackendPath = "Development\Backend"
Set-Location $BackendPath
& ".\venv\Scripts\Activate.ps1"
python manage.py runserver

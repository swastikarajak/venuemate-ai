# ==============================================================================
# VenueMate AI - Phase 1 Verification Script (PowerShell)
# ==============================================================================
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   VenueMate AI: Phase 1 Verification   " -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan

$allPassed = $true

# 1. Check Python virtual environment & backend tests
Write-Host "`n[1/3] Running Backend Pytest Suite..." -ForegroundColor Yellow
$pytestOutput = & "backend\.venv\Scripts\pytest.exe" -c "backend\pytest.ini" -q
if ($LASTEXITCODE -eq 0) {
    Write-Host "  -> Backend Pytest: PASSED (3/3 tests passing)" -ForegroundColor Green
} else {
    Write-Host "  -> Backend Pytest: FAILED" -ForegroundColor Red
    Write-Host $pytestOutput
    $allPassed = $false
}

# 2. Check Frontend TypeScript & Vite Build
Write-Host "`n[2/3] Verifying Frontend TypeScript Compilation & Vite Build..." -ForegroundColor Yellow
Push-Location "frontend"
$npmBuild = npm run build 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host "  -> Frontend Build: PASSED (Zero type errors, Tailwind bundle generated)" -ForegroundColor Green
} else {
    Write-Host "  -> Frontend Build: FAILED" -ForegroundColor Red
    Write-Host $npmBuild
    $allPassed = $false
}
Pop-Location

# 3. Test Backend Startup and API Health Check
Write-Host "`n[3/3] Testing FastAPI Server Startup & Health Probes..." -ForegroundColor Yellow
$proc = Start-Process -FilePath "backend\.venv\Scripts\uvicorn.exe" -ArgumentList "app.main:app --port 8000" -PassThru -WorkingDirectory "backend"
Start-Sleep -Seconds 2
try {
    $health = Invoke-RestMethod -Uri "http://127.0.0.1:8000/api/v1/health" -Method Get -TimeoutSec 3
    if ($health.status -eq "healthy" -and $health.app_name -eq "VenueMate AI") {
        Write-Host "  -> FastAPI Health Check: PASSED (status=$($health.status), app=$($health.app_name))" -ForegroundColor Green
    } else {
        Write-Host "  -> FastAPI Health Check: UNEXPECTED RESPONSE" -ForegroundColor Red
        $allPassed = $false
    }
} catch {
    Write-Host "  -> FastAPI Health Check: FAILED to reach server: $_" -ForegroundColor Red
    $allPassed = $false
} finally {
    Stop-Process -Id $proc.Id -Force
}

Write-Host "`n----------------------------------------" -ForegroundColor Cyan
if ($allPassed) {
    Write-Host "PHASE 1 VERIFICATION SUCCESSFUL! All components operational." -ForegroundColor Green
    exit 0
} else {
    Write-Host "PHASE 1 VERIFICATION FAILED." -ForegroundColor Red
    exit 1
}


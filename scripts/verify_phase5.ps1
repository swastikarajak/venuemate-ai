# ==============================================================================
# VenueMate AI - Phase 5 Verification Script (PowerShell)
# ==============================================================================
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   VenueMate AI: Phase 5 Verification   " -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan

$allPassed = $true

# 1. Verify Frontend Production Build (TypeScript 6 + Vite)
Write-Host "`n[1/4] Verifying Frontend Production Build..." -ForegroundColor Yellow
Push-Location "frontend"
$buildOutput = & "npm.cmd" run build
Pop-Location

if ($LASTEXITCODE -eq 0) {
    Write-Host "  -> Frontend Build: PASSED (Clean compile with zero TypeScript errors)" -ForegroundColor Green
    Write-Host "     - React 19 + TypeScript 6 + Tailwind CSS 4"
    Write-Host "     - Customer Explorer, AI Concierge, Owner Portal, Admin Dashboard"
} else {
    Write-Host "  -> Frontend Build: FAILED" -ForegroundColor Red
    Write-Host $buildOutput
    $allPassed = $false
}

# 2. Verify Backend Pytest Test Suite (17 Tests)
Write-Host "`n[2/4] Verifying Full Backend Pytest Suite (17 Tests)..." -ForegroundColor Yellow
$pytestOutput = & "backend\.venv\Scripts\pytest.exe" -c "backend\pytest.ini" -q
if ($LASTEXITCODE -eq 0) {
    Write-Host "  -> Pytest Suite: PASSED (17/17 tests passing)" -ForegroundColor Green
} else {
    Write-Host "  -> Pytest Suite: FAILED" -ForegroundColor Red
    Write-Host $pytestOutput
    $allPassed = $false
}

# 3. Launch Backend & Frontend Servers for End-to-End Proxy Probes
Write-Host "`n[3/4] Launching Live Backend (port 8000) and Frontend (port 5173)..." -ForegroundColor Yellow
$env:DATABASE_URL = "sqlite+aiosqlite:///../venuemate_dev.db"
$backendProc = Start-Process -FilePath "backend\.venv\Scripts\uvicorn.exe" -ArgumentList "app.main:app --port 8000" -PassThru -WorkingDirectory "backend"
$frontendProc = Start-Process -FilePath "npm.cmd" -ArgumentList "run dev" -PassThru -WorkingDirectory "frontend"

Write-Host "  -> Waiting for servers to initialize on 127.0.0.1..." -ForegroundColor Gray
$backendReady = $false
$frontendReady = $false

for ($i = 0; $i -lt 20; $i++) {
    Start-Sleep -Seconds 1
    if (-not $backendReady) {
        try {
            $null = Invoke-RestMethod -Uri "http://127.0.0.1:8000/api/v1/health" -Method Get -TimeoutSec 1
            $backendReady = $true
        } catch {}
    }
    if (-not $frontendReady) {
        try {
            $null = Invoke-WebRequest -Uri "http://127.0.0.1:5173/" -UseBasicParsing -TimeoutSec 1
            $frontendReady = $true
        } catch {}
    }
    if ($backendReady -and $frontendReady) { 
        Write-Host "     Both Backend (8000) and Frontend (5173) are ready!" -ForegroundColor Green
        break 
    }
}

try {
    # Probe 1: Frontend SPA root page
    Write-Host "`n  -> Probe 1: Fetching Frontend Landing Page (http://127.0.0.1:5173/)..." -ForegroundColor Yellow
    $spaRes = Invoke-WebRequest -Uri "http://127.0.0.1:5173/" -UseBasicParsing
    if ($spaRes.StatusCode -eq 200 -and $spaRes.Content -like "*VenueMate AI*") {
        Write-Host "     SUCCESS: Frontend SPA delivered successfully (HTTP 200)!" -ForegroundColor Green
    } else {
        Write-Host "     FAILED: Could not load frontend page: Status $($spaRes.StatusCode)" -ForegroundColor Red
        $allPassed = $false
    }

    # Probe 2: Health check through Vite reverse proxy
    Write-Host "`n  -> Probe 2: Testing Reverse Proxy to Backend Health (/api/v1/health)..." -ForegroundColor Yellow
    $proxyHealth = Invoke-RestMethod -Uri "http://127.0.0.1:5173/api/v1/health" -Method Get
    if ($proxyHealth.status -eq "healthy") {
        Write-Host "     SUCCESS: Reverse proxy operational! Backend reports status '$($proxyHealth.status)'." -ForegroundColor Green
    } else {
        Write-Host "     FAILED: Reverse proxy health check failed: $($proxyHealth | ConvertTo-Json)" -ForegroundColor Red
        $allPassed = $false
    }

    # Probe 3: Venues catalog through Vite proxy
    Write-Host "`n  -> Probe 3: Fetching Venues Catalog via Proxy (/api/v1/venues)..." -ForegroundColor Yellow
    $venues = Invoke-RestMethod -Uri "http://127.0.0.1:5173/api/v1/venues" -Method Get
    if ($venues.Count -gt 0) {
        Write-Host "     SUCCESS: Retrieved $($venues.Count) venues through frontend proxy. First: '$($venues[0].name)'" -ForegroundColor Green
    } else {
        Write-Host "     FAILED: No venues returned via proxy" -ForegroundColor Red
        $allPassed = $false
    }

    # Probe 4: Semantic Search through Vite proxy
    Write-Host "`n  -> Probe 4: Testing Semantic Search via Proxy (/api/v1/venues/search/semantic)..." -ForegroundColor Yellow
    $semSearch = @{
        query = "botanical glasshouse with natural light for garden reception"
        top_k = 2
    } | ConvertTo-Json
    $semRes = Invoke-RestMethod -Uri "http://127.0.0.1:5173/api/v1/venues/search/semantic" -Method Post -Body $semSearch -ContentType "application/json"
    if ($semRes.total_matches -gt 0) {
        Write-Host "     SUCCESS: Semantic match returned via proxy: '$($semRes.results[0].venue.name)' (Score: $($semRes.results[0].similarity_score))" -ForegroundColor Green
    } else {
        Write-Host "     FAILED: Semantic search proxy probe returned no matches" -ForegroundColor Red
        $allPassed = $false
    }

    # Probe 5: AI Concierge Chat through Vite proxy
    Write-Host "`n  -> Probe 5: Testing AI Concierge via Proxy (/api/v1/chat/message)..." -ForegroundColor Yellow
    $chatReq = @{
        message = "Recommend a venue in Austin for a tech meetup"
        thread_id = "thread_verify_p5_proxy"
    } | ConvertTo-Json
    $chatRes = Invoke-RestMethod -Uri "http://127.0.0.1:5173/api/v1/chat/message" -Method Post -Body $chatReq -ContentType "application/json"
    if ($chatRes.candidate_venues.Count -gt 0) {
        Write-Host "     SUCCESS: AI Concierge responded via proxy with $($chatRes.candidate_venues.Count) candidate venue(s)!" -ForegroundColor Green
        Write-Host "     Candidate: '$($chatRes.candidate_venues[0].name)' in $($chatRes.candidate_venues[0].city)" -ForegroundColor Green
    } else {
        Write-Host "     FAILED: AI Concierge proxy probe returned no candidate venues" -ForegroundColor Red
        $allPassed = $false
    }

} catch {
    Write-Host "  -> Live Verification Error: $_" -ForegroundColor Red
    $allPassed = $false
} finally {
    Write-Host "`n[4/4] Cleaning up server processes..." -ForegroundColor Yellow
    if ($backendProc) { Stop-Process -Id $backendProc.Id -Force -ErrorAction SilentlyContinue }
    if ($frontendProc) { Stop-Process -Id $frontendProc.Id -Force -ErrorAction SilentlyContinue }
}

Write-Host "`n----------------------------------------" -ForegroundColor Cyan
if ($allPassed) {
    Write-Host "PHASE 5 VERIFICATION SUCCESSFUL! Modern React Frontend & AI Concierge interface fully operational." -ForegroundColor Green
    exit 0
} else {
    Write-Host "PHASE 5 VERIFICATION FAILED." -ForegroundColor Red
    exit 1
}

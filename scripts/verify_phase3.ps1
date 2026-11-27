# ==============================================================================
# VenueMate AI - Phase 3 Verification Script (PowerShell)
# ==============================================================================
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   VenueMate AI: Phase 3 Verification   " -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan

$allPassed = $true

# 1. Run Complete Pytest Suite (14 Tests)
Write-Host "`n[1/2] Running Complete Pytest Suite (14 Tests)..." -ForegroundColor Yellow
$pytestOutput = & "backend\.venv\Scripts\pytest.exe" -c "backend\pytest.ini" -q
if ($LASTEXITCODE -eq 0) {
    Write-Host "  -> Pytest Suite: PASSED (14/14 tests passing)" -ForegroundColor Green
    Write-Host "     - test_vector_search.py (Deterministic Embeddings, Vector Hybrid Filtering, REST Endpoint)"
    Write-Host "     - test_bookings.py (Quotes, Drafts, Human Confirmation, Concurrency Rejection, Cancellation)"
    Write-Host "     - test_venues.py (List, City/Capacity/Price Filtering, Details, 404s)"
    Write-Host "     - test_health.py (Root, App Health, DB Connectivity)"
} else {
    Write-Host "  -> Pytest Suite: FAILED" -ForegroundColor Red
    Write-Host $pytestOutput
    $allPassed = $false
}

# 2. Live Server Hybrid Semantic Search Probes
Write-Host "`n[2/2] Testing Hybrid Semantic Vector Search against Live FastAPI..." -ForegroundColor Yellow
$env:DATABASE_URL = "sqlite+aiosqlite:///../venuemate_dev.db"
$proc = Start-Process -FilePath "backend\.venv\Scripts\uvicorn.exe" -ArgumentList "app.main:app --port 8000" -PassThru -WorkingDirectory "backend"
Start-Sleep -Seconds 3

try {
    # Probe 1: Semantic Query for Speakeasy & Historic Vault
    $search1Payload = @{
        query = "intimate speakeasy cocktail bar hidden inside historic vault"
        top_k = 2
    } | ConvertTo-Json
    $res1 = Invoke-RestMethod -Uri "http://127.0.0.1:8000/api/v1/venues/search/semantic" -Method Post -Body $search1Payload -ContentType "application/json"
    Write-Host "  -> Probe 1 ('intimate speakeasy...'): Returned $($res1.total_matches) match(es)" -ForegroundColor Green
    $top1 = $res1.results[0]
    Write-Host "     Top Match: '$($top1.venue.name)' in $($top1.venue.city) (Score: $($top1.similarity_score))" -ForegroundColor Green
    if ($top1.venue.name -like "*Speakeasy*") {
        Write-Host "     Verification: Correct venue matched by semantic vibe!" -ForegroundColor Green
    } else {
        Write-Host "     Verification: Unexpected top match: $($top1.venue.name)" -ForegroundColor Red
        $allPassed = $false
    }

    # Probe 2: Hybrid Query (Semantic query + Relational City Filter = Austin)
    $search2Payload = @{
        query = "high-tech auditorium with dual 4K laser projection"
        city = "Austin"
        top_k = 2
    } | ConvertTo-Json
    $res2 = Invoke-RestMethod -Uri "http://127.0.0.1:8000/api/v1/venues/search/semantic" -Method Post -Body $search2Payload -ContentType "application/json"
    Write-Host "`n  -> Probe 2 (Hybrid: 'high-tech auditorium' + City: 'Austin'): Returned $($res2.total_matches) match(es)" -ForegroundColor Green
    $top2 = $res2.results[0]
    Write-Host "     Top Match: '$($top2.venue.name)' in $($top2.venue.city)" -ForegroundColor Green
    if ($top2.venue.city -eq "Austin" -and $top2.venue.name -like "*Foundry*") {
        Write-Host "     Verification: Correct hybrid match combining vector similarity & city filter!" -ForegroundColor Green
    } else {
        Write-Host "     Verification: Hybrid filter mismatch: $($top2.venue.name) in $($top2.venue.city)" -ForegroundColor Red
        $allPassed = $false
    }

} catch {
    Write-Host "  -> Live Verification FAILED: $_" -ForegroundColor Red
    $allPassed = $false
} finally {
    Stop-Process -Id $proc.Id -Force
}

Write-Host "`n----------------------------------------" -ForegroundColor Cyan
if ($allPassed) {
    Write-Host "PHASE 3 VERIFICATION SUCCESSFUL! ChromaDB vector store & hybrid search operational." -ForegroundColor Green
    exit 0
} else {
    Write-Host "PHASE 3 VERIFICATION FAILED." -ForegroundColor Red
    exit 1
}

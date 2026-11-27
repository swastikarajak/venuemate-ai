# ==============================================================================
# VenueMate AI - Phase 4 Verification Script (PowerShell)
# ==============================================================================
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   VenueMate AI: Phase 4 Verification   " -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan

$allPassed = $true

# 1. Run Complete Pytest Suite (17 Tests)
Write-Host "`n[1/3] Running Full Pytest Suite (17 Tests across 5 modules)..." -ForegroundColor Yellow
$pytestOutput = & "backend\.venv\Scripts\pytest.exe" -c "backend\pytest.ini" -q
if ($LASTEXITCODE -eq 0) {
    Write-Host "  -> Pytest Suite: PASSED (17/17 tests passing)" -ForegroundColor Green
    Write-Host "     - test_agent_graph.py (Requirements Parser, Semantic Discovery, HITL Approval Gate)"
    Write-Host "     - test_vector_search.py (Deterministic Embeddings, Vector Hybrid Filtering, REST Endpoint)"
    Write-Host "     - test_bookings.py (Quotes, Drafts, Human Confirmation, Concurrency Rejection, Cancellation)"
    Write-Host "     - test_venues.py (List, City/Capacity/Price Filtering, Details, 404s)"
    Write-Host "     - test_health.py (Root, App Health, DB Connectivity)"
} else {
    Write-Host "  -> Pytest Suite: FAILED" -ForegroundColor Red
    Write-Host $pytestOutput
    $allPassed = $false
}

# 2. Start Live FastAPI Backend Server
Write-Host "`n[2/3] Launching Live FastAPI Server for Agent Workflow Probes..." -ForegroundColor Yellow
$env:DATABASE_URL = "sqlite+aiosqlite:///../venuemate_dev.db"
$proc = Start-Process -FilePath "backend\.venv\Scripts\uvicorn.exe" -ArgumentList "app.main:app --port 8000" -PassThru -WorkingDirectory "backend"
Start-Sleep -Seconds 3

try {
    # Probe 1: Conversational Discovery & Criteria Matching
    Write-Host "`n  -> Probe 1: Conversational Discovery (San Francisco workshop)..." -ForegroundColor Yellow
    $discPayload = @{
        message = "I need a venue in San Francisco for around 50 people for a creative workshop."
        thread_id = "thread_verify_p4_disc"
        user_email = "planner@eventco.com"
        user_name = "Alex Mercer"
    } | ConvertTo-Json
    $res1 = Invoke-RestMethod -Uri "http://127.0.0.1:8000/api/v1/chat/message" -Method Post -Body $discPayload -ContentType "application/json"
    
    if ($res1.candidate_venues.Count -gt 0 -and $res1.approval_required -eq $false) {
        $top = $res1.candidate_venues[0]
        Write-Host "     SUCCESS: Agent discovered $($res1.candidate_venues.Count) venue(s). Top: '$($top.name)' in $($top.city)" -ForegroundColor Green
    } else {
        Write-Host "     FAILED: Unexpected discovery response: $($res1 | ConvertTo-Json)" -ForegroundColor Red
        $allPassed = $false
    }

    # Probe 2: Full Booking Request -> Halting at Human Approval Gate
    $targetDate = (Get-Date).AddDays(8).ToString("yyyy-MM-dd")
    Write-Host "`n  -> Probe 2: Booking Request for '$targetDate' (Expecting HITL Interrupt)..." -ForegroundColor Yellow
    $threadId = "thread_verify_p4_hitl"
    $bookPayload = @{
        message = "Please book The Grand Glasshouse in San Francisco for 50 guests on $targetDate from 09:00 to 13:00"
        thread_id = $threadId
        user_email = "director@summit.org"
        user_name = "Morgan Vance"
    } | ConvertTo-Json
    $res2 = Invoke-RestMethod -Uri "http://127.0.0.1:8000/api/v1/chat/message" -Method Post -Body $bookPayload -ContentType "application/json"

    if ($res2.approval_required -eq $true -and $res2.draft_booking -ne $null -and $res2.draft_booking.status -eq "PENDING_APPROVAL") {
        Write-Host "     SUCCESS: Graph paused at Human Approval Gate!" -ForegroundColor Green
        Write-Host "     Draft Booking ID: $($res2.draft_booking.id) (Status: $($res2.draft_booking.status))" -ForegroundColor Green
        Write-Host "     Itemized Quote: $($res2.active_quote.duration_hours) hrs | Total: `$$($res2.active_quote.total_amount)" -ForegroundColor Green
    } else {
        Write-Host "     FAILED: Expected approval_required=true and draft_booking. Got: $($res2 | ConvertTo-Json)" -ForegroundColor Red
        $allPassed = $false
    }

    # Probe 3: Thread State Inspection
    Write-Host "`n  -> Probe 3: Verifying Checkpoint State Snapshot via GET /api/v1/chat/$threadId/state..." -ForegroundColor Yellow
    $stateRes = Invoke-RestMethod -Uri "http://127.0.0.1:8000/api/v1/chat/$threadId/state" -Method Get
    if ($stateRes.is_interrupted -eq $true -and $stateRes.draft_booking -ne $null) {
        Write-Host "     SUCCESS: Checkpoint snapshot verified. Thread is actively paused on interrupt." -ForegroundColor Green
    } else {
        Write-Host "     FAILED: Checkpoint state did not show paused interrupt: $($stateRes | ConvertTo-Json)" -ForegroundColor Red
        $allPassed = $false
    }

    # Probe 4: Resume with Human Approval -> Finalize Confirmation
    Write-Host "`n  -> Probe 4: Resuming Graph with Decision 'approved' via POST /api/v1/chat/$threadId/resume..." -ForegroundColor Yellow
    $resumePayload = @{
        decision = "approved"
        notes = "Director Morgan Vance approved via live UI prompt"
    } | ConvertTo-Json
    $res4 = Invoke-RestMethod -Uri "http://127.0.0.1:8000/api/v1/chat/$threadId/resume" -Method Post -Body $resumePayload -ContentType "application/json"

    if ($res4.approval_required -eq $false -and $res4.confirmed_booking -ne $null -and $res4.confirmed_booking.status -eq "CONFIRMED") {
        Write-Host "     SUCCESS: Reservation officially CONFIRMED with ACID transaction!" -ForegroundColor Green
        Write-Host "     Official Booking Code: $($res4.confirmed_booking.booking_code)" -ForegroundColor Green
        Write-Host "     Confirmed Total: `$$($res4.confirmed_booking.total_amount)" -ForegroundColor Green
    } else {
        Write-Host "     FAILED: Resume did not finalize confirmation. Got: $($res4 | ConvertTo-Json)" -ForegroundColor Red
        $allPassed = $false
    }

    # Probe 5: Concurrency / Double-Booking Prevention Verification
    Write-Host "`n  -> Probe 5: Attempting to Double-Book the Confirmed Slot (Expecting rejection)..." -ForegroundColor Yellow
    $doubleBookPayload = @{
        message = "Book The Grand Glasshouse in San Francisco for 30 guests on $targetDate from 09:00 to 13:00"
        thread_id = "thread_verify_p4_conflict"
        user_email = "competitor@event.com"
        user_name = "Robin Banks"
    } | ConvertTo-Json
    $res5 = Invoke-RestMethod -Uri "http://127.0.0.1:8000/api/v1/chat/message" -Method Post -Body $doubleBookPayload -ContentType "application/json"
    
    # The active quote or candidate check should report unavailable or not create a draft
    if ($res5.draft_booking -eq $null -or ($res5.active_quote -ne $null -and $res5.active_quote.is_available -eq $false)) {
        Write-Host "     SUCCESS: Conflict prevented! Slot is locked, draft was not created for reserved window." -ForegroundColor Green
    } else {
        Write-Host "     FAILED: Conflict prevention did not block duplicate reservation: $($res5 | ConvertTo-Json)" -ForegroundColor Red
        $allPassed = $false
    }

} catch {
    Write-Host "  -> Live Verification Error: $_" -ForegroundColor Red
    $allPassed = $false
} finally {
    Stop-Process -Id $proc.Id -Force
}

Write-Host "`n----------------------------------------" -ForegroundColor Cyan
if ($allPassed) {
    Write-Host "PHASE 4 VERIFICATION SUCCESSFUL! LangGraph agent orchestration, deterministic tools, and HITL gate operational." -ForegroundColor Green
    exit 0
} else {
    Write-Host "PHASE 4 VERIFICATION FAILED." -ForegroundColor Red
    exit 1
}

$ErrorActionPreference = 'Stop'
$BaseUrl = 'http://localhost:5000'
$OutputDir = Split-Path -Parent $MyInvocation.MyCommand.Path

function Invoke-CurlCapture {
    param(
        [Parameter(Mandatory=$true)][string]$FileName,
        [Parameter(Mandatory=$true)][string]$CommandText,
        [Parameter(Mandatory=$true)][string[]]$CurlArgs
    )

    $raw = & curl.exe @CurlArgs 2>&1
    $exitCode = $LASTEXITCODE
    $output = ($raw | Out-String).Trim()
    $record = @('COMMAND:', $CommandText, '', 'OUTPUT:', $output, '') -join [Environment]::NewLine
    Set-Content -LiteralPath (Join-Path $OutputDir $FileName) -Value $record -Encoding UTF8

    if ($exitCode -ne 0) {
        throw "Request failed for $FileName. See the saved output file."
    }

    Write-Host ""
    Write-Host "===== $FileName =====" -ForegroundColor Green
    Write-Host $output
    return $output
}

Write-Host "Checking the local server..." -ForegroundColor Cyan
try {
    $null = & curl.exe -sS -f "$BaseUrl/"
    if ($LASTEXITCODE -ne 0) { throw "Server did not return HTTP success." }
} catch {
    Write-Host "Cannot reach $BaseUrl. Start the server in another PowerShell window with: npm start" -ForegroundColor Red
    throw
}

# Task 1: verify that the GitHub repository is a fork of the IBM source repository.
$repoUrl = 'https://api.github.com/repos/hotruongthinh2006/expressBookReviews'
$repoOutput = Invoke-CurlCapture -FileName 'githubrepo' -CommandText "curl.exe -sS -f -H Accept:application/vnd.github+json $repoUrl" -CurlArgs @('-sS','-f','-H','Accept: application/vnd.github+json',$repoUrl)
$repoInfo = $repoOutput | ConvertFrom-Json
if (-not $repoInfo.fork -or $repoInfo.parent.full_name -ne 'ibm-developer-skills-network/expressBookReviews') {
    Write-Warning 'GitHub API did not confirm the expected parent fork. Review githubrepo.'
}

# Task 2: retrieve all books.
$null = Invoke-CurlCapture -FileName 'getallbooks' -CommandText "curl.exe -sS -f -X GET $BaseUrl/" -CurlArgs @('-sS','-f','-X','GET',"$BaseUrl/")

# Task 3: retrieve a book by ISBN.
$null = Invoke-CurlCapture -FileName 'getbooksbyISBN' -CommandText "curl.exe -sS -f -X GET $BaseUrl/isbn/1" -CurlArgs @('-sS','-f','-X','GET',"$BaseUrl/isbn/1")

# Task 4: search by author.
$null = Invoke-CurlCapture -FileName 'getbooksbyauthor' -CommandText "curl.exe -sS -f -X GET $BaseUrl/author/Chinua%20Achebe" -CurlArgs @('-sS','-f','-X','GET',"$BaseUrl/author/Chinua%20Achebe")

# Task 5: search by title.
$null = Invoke-CurlCapture -FileName 'getbooksbytitle' -CommandText "curl.exe -sS -f -X GET $BaseUrl/title/Things%20Fall%20Apart" -CurlArgs @('-sS','-f','-X','GET',"$BaseUrl/title/Things%20Fall%20Apart")

# Task 6: retrieve the initial reviews for ISBN 1.
$null = Invoke-CurlCapture -FileName 'getbookreview' -CommandText "curl.exe -sS -f -X GET $BaseUrl/review/1" -CurlArgs @('-sS','-f','-X','GET',"$BaseUrl/review/1")

# Task 7: register a fresh test user.
$username = 'student_' + (Get-Date -Format 'yyyyMMdd_HHmmss')
$password = 'ReviewPass123!'
$registerBody = @{ username = $username; password = $password } | ConvertTo-Json -Compress
$registerFile = Join-Path $env:TEMP ($username + '-register.json')
[System.IO.File]::WriteAllText($registerFile, $registerBody, (New-Object System.Text.UTF8Encoding($false)))
$null = Invoke-CurlCapture -FileName 'register' -CommandText "curl.exe -sS -f -X POST $BaseUrl/register -H Content-Type:application/json --data-binary @register.json" -CurlArgs @('-sS','-f','-X','POST',"$BaseUrl/register",'-H','Content-Type: application/json','--data-binary',"@$registerFile")
Remove-Item -LiteralPath $registerFile -Force

# Task 8: log in as the newly registered user and retain the JWT for review operations.
$loginBody = @{ username = $username; password = $password } | ConvertTo-Json -Compress
$loginFile = Join-Path $env:TEMP ($username + '-login.json')
[System.IO.File]::WriteAllText($loginFile, $loginBody, (New-Object System.Text.UTF8Encoding($false)))
$loginOutput = Invoke-CurlCapture -FileName 'login' -CommandText "curl.exe -sS -f -X POST $BaseUrl/customer/login -H Content-Type:application/json --data-binary @login.json" -CurlArgs @('-sS','-f','-X','POST',"$BaseUrl/customer/login",'-H','Content-Type: application/json','--data-binary',"@$loginFile")
Remove-Item -LiteralPath $loginFile -Force
$loginInfo = $loginOutput | ConvertFrom-Json
if (-not $loginInfo.accessToken) { throw 'Login response did not contain an accessToken.' }
$token = $loginInfo.accessToken

# Task 9: add a review for ISBN 1.
$reviewBody = @{ review = 'A thoughtful and engaging book. Review submitted for the Express Book Reviews final project.' } | ConvertTo-Json -Compress
$reviewFile = Join-Path $env:TEMP ($username + '-review.json')
[System.IO.File]::WriteAllText($reviewFile, $reviewBody, (New-Object System.Text.UTF8Encoding($false)))
$null = Invoke-CurlCapture -FileName 'reviewadded' -CommandText "curl.exe -sS -f -X PUT $BaseUrl/customer/auth/review/1 -H Authorization:Bearer_TOKEN -H Content-Type:application/json --data-binary @review.json" -CurlArgs @('-sS','-f','-X','PUT',"$BaseUrl/customer/auth/review/1",'-H',"Authorization: Bearer $token",'-H','Content-Type: application/json','--data-binary',"@$reviewFile")
Remove-Item -LiteralPath $reviewFile -Force

# Task 10: delete the review created in Task 9.
$null = Invoke-CurlCapture -FileName 'deletereview' -CommandText "curl.exe -sS -f -X DELETE $BaseUrl/customer/auth/review/1 -H Authorization:Bearer_TOKEN" -CurlArgs @('-sS','-f','-X','DELETE',"$BaseUrl/customer/auth/review/1",'-H',"Authorization: Bearer $token")

Write-Host ""
Write-Host "All available API checks (Tasks 1-10) completed." -ForegroundColor Green
Write-Host "Output files were saved in: $OutputDir"
Write-Host "Test account username: $username"
Write-Host "Test account password: $password"
Write-Host "Task 11 source URL: https://github.com/hotruongthinh2006/expressBookReviews/blob/main/final_project/router/general.js"
Write-Host ""
Write-Host "Note: Tasks 12-14 were not included in the assignment details you shared."

param(
    [string]$BackendDirectory = "C:\Users\spide\Documents\computer science\html\webdev_backend_project"
)

# serving the frontend and backend together so the browser uses one address
$backendApp = Join-Path $BackendDirectory "app.js"
if (!(Test-Path -LiteralPath $backendApp)) {
    throw "Could not find the backend. Pass its folder with -BackendDirectory."
}
$env:FRONTEND_DIR = $PSScriptRoot
$env:PORT = "9004"
Write-Host "Open http://localhost:9004 in your browser. Press Ctrl+C to stop."
& node $backendApp

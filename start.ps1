$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
Write-Host "Homologação local disponível em http://127.0.0.1:8765/"
python -m http.server 8765 --directory $projectRoot

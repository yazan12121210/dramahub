param(
    [int]$Port = 5555,
    [string]$BindAddress = "0.0.0.0"
)

$ErrorActionPreference = "Stop"
$root = [System.IO.Path]::GetFullPath($PSScriptRoot)

$mimeTypes = @{
    ".html" = "text/html; charset=utf-8"
    ".css"  = "text/css; charset=utf-8"
    ".js"   = "application/javascript; charset=utf-8"
    ".json" = "application/json; charset=utf-8"
    ".png"  = "image/png"
    ".webp" = "image/webp"
    ".svg"  = "image/svg+xml"
    ".ico"  = "image/x-icon"
    ".apk"  = "application/vnd.android.package-archive"
}

Write-Host "Starting DramaHub server..."

$ip = [System.Net.IPAddress]::Parse($BindAddress)
$listener = New-Object System.Net.Sockets.TcpListener($ip, $Port)

try {
    $listener.Start()
} catch {
    # Check if an existing DramaHub instance is already serving on this port
    try {
        $ProgressPreference = "SilentlyContinue"
        $probe = Invoke-WebRequest -Uri "http://127.0.0.1:$Port/" -UseBasicParsing -TimeoutSec 2
        if ($probe.StatusCode -eq 200 -and $probe.Content -match "DramaHub|دراما هب") {
            Write-Host "DramaHub server running at http://localhost:$Port/ (already active)"
            exit 0
        }
    } catch {}
    Write-Error "Port $Port is already in use by another program. Try: powershell -ExecutionPolicy Bypass -File server.ps1 -Port 5556"
    exit 1
}

# Print local & LAN URLs so the user can open it on both PC and phone
Write-Host "DramaHub server running at http://localhost:$Port/"
try {
    $lanIps = [System.Net.Dns]::GetHostAddresses([System.Net.Dns]::GetHostName()) |
        Where-Object { $_.AddressFamily -eq [System.Net.Sockets.AddressFamily]::InterNetwork -and -not [System.Net.IPAddress]::IsLoopback($_) } |
        Select-Object -ExpandProperty IPAddressToString
    foreach ($lanIp in $lanIps) {
        Write-Host "Mobile Wi-Fi URL: http://${lanIp}:$Port/"
    }
} catch {}
Write-Host "Press Ctrl+C to stop."

function Send-SimpleResponse($stream, [int]$code, [string]$statusText, [string]$bodyText) {
    $bodyBytes = [System.Text.Encoding]::UTF8.GetBytes($bodyText)
    $headers = "HTTP/1.1 $code $statusText`r`nContent-Type: text/plain; charset=utf-8`r`nContent-Length: $($bodyBytes.Length)`r`nConnection: close`r`n`r`n"
    $headerBytes = [System.Text.Encoding]::ASCII.GetBytes($headers)
    $stream.Write($headerBytes, 0, $headerBytes.Length)
    $stream.Write($bodyBytes, 0, $bodyBytes.Length)
}

try {
    while ($true) {
        $client = $listener.AcceptTcpClient()
        try {
            $stream = $client.GetStream()
            $reader = New-Object System.IO.StreamReader($stream, [System.Text.Encoding]::ASCII, $false, 1024, $true)
            $requestLine = $reader.ReadLine()
            if ([string]::IsNullOrWhiteSpace($requestLine)) {
                $client.Close()
                continue
            }

            $rangeHeader = $null
            while ($true) {
                $line = $reader.ReadLine()
                if ([string]::IsNullOrEmpty($line)) { break }
                if ($line -match '^Range:\s*bytes=(\d*)-(\d*)$') {
                    $rangeHeader = $matches
                }
            }

            $parts = $requestLine.Split(' ')
            if ($parts.Length -lt 2) {
                Send-SimpleResponse $stream 400 "Bad Request" "Bad Request"
                $client.Close()
                continue
            }

            $method = $parts[0].ToUpperInvariant()
            $rawUrl = $parts[1].Split('?')[0]
            $relPath = [System.Uri]::UnescapeDataString($rawUrl.TrimStart('/'))
            if ([string]::IsNullOrWhiteSpace($relPath)) {
                $relPath = "index.html"
            }

            $relPath = $relPath.Replace('/', [System.IO.Path]::DirectorySeparatorChar)
            $fullPath = [System.IO.Path]::GetFullPath([System.IO.Path]::Combine($root, $relPath))

            if (-not $fullPath.StartsWith($root, [System.StringComparison]::OrdinalIgnoreCase) -or -not (Test-Path -LiteralPath $fullPath -PathType Leaf)) {
                Send-SimpleResponse $stream 404 "Not Found" "404 Not Found"
                $client.Close()
                continue
            }

            $ext = [System.IO.Path]::GetExtension($fullPath).ToLowerInvariant()
            $contentType = if ($mimeTypes.ContainsKey($ext)) { $mimeTypes[$ext] } else { "application/octet-stream" }
            $fileInfo = Get-Item -LiteralPath $fullPath
            $totalLen = $fileInfo.Length

            $start = 0L
            $end = $totalLen - 1L
            $isPartial = $false

            if ($rangeHeader -and $totalLen -gt 0) {
                $sStr = $rangeHeader[1]
                $eStr = $rangeHeader[2]
                if ($sStr -ne "") { $start = [int64]$sStr }
                if ($eStr -ne "") { $end = [int64]$eStr }
                if ($end -ge $totalLen) { $end = $totalLen - 1L }
                if ($start -ge 0 -and $start -le $end) {
                    $isPartial = $true
                }
            }

            $contentLen = ($end - $start) + 1L
            $headerSb = New-Object System.Text.StringBuilder
            if ($isPartial) {
                [void]$headerSb.Append("HTTP/1.1 206 Partial Content`r`n")
                [void]$headerSb.Append("Content-Range: bytes $start-$end/$totalLen`r`n")
            } else {
                [void]$headerSb.Append("HTTP/1.1 200 OK`r`n")
            }
            [void]$headerSb.Append("Accept-Ranges: bytes`r`n")
            [void]$headerSb.Append("Content-Type: $contentType`r`n")
            [void]$headerSb.Append("Content-Length: $contentLen`r`n")
            [void]$headerSb.Append("Cache-Control: no-cache`r`n")
            if ($ext -eq ".apk") {
                [void]$headerSb.Append("Content-Disposition: attachment; filename=`"$($fileInfo.Name)`"`r`n")
            }
            [void]$headerSb.Append("Connection: close`r`n`r`n")

            $headerBytes = [System.Text.Encoding]::ASCII.GetBytes($headerSb.ToString())
            $stream.Write($headerBytes, 0, $headerBytes.Length)

            if ($method -ne "HEAD") {
                $fs = [System.IO.File]::OpenRead($fullPath)
                try {
                    if ($start -gt 0) {
                        [void]$fs.Seek($start, [System.IO.SeekOrigin]::Begin)
                    }
                    $remaining = $contentLen
                    $buffer = New-Object byte[] 65536
                    while ($remaining -gt 0) {
                        $toRead = [int][Math]::Min($buffer.Length, $remaining)
                        $read = $fs.Read($buffer, 0, $toRead)
                        if ($read -le 0) { break }
                        $stream.Write($buffer, 0, $read)
                        $remaining -= $read
                    }
                } finally {
                    $fs.Dispose()
                }
            }
            $stream.Flush()
        } catch {
            # Ignore client disconnect
        } finally {
            $client.Close()
        }
    }
} finally {
    $listener.Stop()
}

param([string]$extra='')
$d=Join-Path $env:LOCALAPPDATA 'redline-chrome' # a profile of its own, or Chrome ignores the flag for the card
$old=@(Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" | Where-Object { $_.CommandLine -match 'redline-chrome' -and $_.CommandLine -notmatch '--type=' })
foreach($o in $old){ [void](Get-Process -Id $o.ProcessId).CloseMainWindow() }; if($old){ Start-Sleep 3 }
$c=@("$env:ProgramFiles\Google\Chrome\Application\chrome.exe","${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
$a=@("--user-data-dir=$d",'--force_high_performance_gpu','--no-first-run','--no-default-browser-check','--hide-crash-restore-bubble','--start-maximized','--new-window'); if($extra){ $a+=$extra }
Start-Process $c -ArgumentList ($a+'https://dashedthoughts.github.io/home/#/play')

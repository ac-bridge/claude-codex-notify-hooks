# Claude Code custom statusLine script for Windows PowerShell: model, folder, git branch, context %.
[Console]::InputEncoding = [Text.Encoding]::UTF8
$raw = [Console]::In.ReadToEnd()
if (-not $raw) { exit 0 }

$data = $raw | ConvertFrom-Json
$model = if ($data.model.display_name) { $data.model.display_name } else { 'Claude' }
$dir = if ($data.workspace.current_dir) { $data.workspace.current_dir } else { '' }
$pct = if ($null -ne $data.context_window.used_percentage) { [math]::Floor([double]$data.context_window.used_percentage) } else { 0 }
$folder = if ($dir) { Split-Path -Leaf $dir } else { '.' }

$branch = ''
if ($dir -and (Test-Path $dir)) {
  try { $branch = (git -C $dir symbolic-ref --short HEAD 2>$null).Trim() } catch { $branch = '' }
}

$out = "[$model] $folder"
if ($branch) { $out += " ($branch)" }
$out += " | ctx $pct%"
Write-Output $out

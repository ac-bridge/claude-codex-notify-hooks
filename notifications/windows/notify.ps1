# Show a native Windows toast notification for a Claude Code or Codex hook.
# Requires no PowerShell modules (no BurntToast needed).
[Console]::InputEncoding = [Text.Encoding]::UTF8
$raw = [Console]::In.ReadToEnd()
$hook = $null
if ($raw -and $raw.Trim().StartsWith('{')) {
  try { $hook = $raw | ConvertFrom-Json } catch { $hook = $null }
}

$title = if ($args.Count -ge 1 -and $args[0]) { $args[0] } else { 'Claude Code' }
$body = if ($hook -and $hook.message) {
  $hook.message
} elseif ($args.Count -ge 2 -and $args[1]) {
  $args[1]
} else {
  'Finished'
}

$manager = [Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime]
$xml = $manager::GetTemplateContent([Windows.UI.Notifications.ToastTemplateType]::ToastText02)
$lines = $xml.GetElementsByTagName('text')
[void]$lines.Item(0).AppendChild($xml.CreateTextNode($title))
[void]$lines.Item(1).AppendChild($xml.CreateTextNode($body))

$appId = '{1AC14E77-02E7-4E5D-B744-2EB1AE5198B7}\WindowsPowerShell\v1.0\powershell.exe'
$manager::CreateToastNotifier($appId).Show([Windows.UI.Notifications.ToastNotification]::new($xml))

# Synthèse vocale locale (voix Windows OneCore) : un fichier WAV par réplique.
# Usage : powershell -File tts.ps1 -Voice Julie -OutDir <dossier> -Rate 1.0
param(
  [string]$Voice = 'Julie',
  [string]$OutDir,
  [double]$Rate = 1.0
)

Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Media.SpeechSynthesis.SpeechSynthesizer, Windows.Media.SpeechSynthesis, ContentType = WindowsRuntime]
$null = [Windows.Storage.Streams.DataReader, Windows.Storage.Streams, ContentType = WindowsRuntime]

# Attente d'une opération WinRT asynchrone depuis PowerShell 5.1
$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'
})[0]
function Wait-Op($op, [Type]$type) {
  $task = $asTask.MakeGenericMethod($type).Invoke($null, @($op))
  $task.Wait() | Out-Null
  $task.Result
}

$synth = New-Object Windows.Media.SpeechSynthesis.SpeechSynthesizer
$v = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices | Where-Object { $_.DisplayName -like "*$Voice*" } | Select-Object -First 1
if (-not $v) { throw "Voix $Voice introuvable" }
$synth.Voice = $v
$synth.Options.SpeakingRate = $Rate

$lines = Get-Content -Encoding UTF8 (Join-Path $OutDir 'script.txt')
$i = 0
foreach ($line in $lines) {
  if (-not $line.Trim()) { continue }
  $i++
  $stream = Wait-Op ($synth.SynthesizeTextToStreamAsync($line)) ([Windows.Media.SpeechSynthesis.SpeechSynthesisStream])
  $reader = New-Object Windows.Storage.Streams.DataReader($stream.GetInputStreamAt(0))
  $size = [uint32]$stream.Size
  $null = Wait-Op ($reader.LoadAsync($size)) ([uint32])
  $bytes = New-Object byte[] $size
  $reader.ReadBytes($bytes)
  [System.IO.File]::WriteAllBytes((Join-Path $OutDir ("voix_{0:D2}.wav" -f $i)), $bytes)
}
"$i répliques générées avec $($v.DisplayName)"

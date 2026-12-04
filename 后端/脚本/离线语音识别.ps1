param([string]$wavPath)
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8
Add-Type -AssemblyName System.Speech
try {
    if (-not (Test-Path $wavPath)) {
        Write-Output ""
        exit 0
    }
    $recognizer = New-Object System.Speech.Recognition.SpeechRecognitionEngine(New-Object System.Globalization.CultureInfo('zh-CN'))
    $grammar = New-Object System.Speech.Recognition.DictationGrammar
    $recognizer.LoadGrammar($grammar)
    $recognizer.SetInputToWaveFile($wavPath)
    $result = $recognizer.Recognize([TimeSpan]::FromSeconds(10))
    if ($result -and $result.Text) {
        Write-Output ($result.Text.Trim())
    } else {
        Write-Output ""
    }
    $recognizer.Dispose()
} catch {
    Write-Output ""
}

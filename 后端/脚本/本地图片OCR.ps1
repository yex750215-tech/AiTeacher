[Console]::InputEncoding = [System.Text.Encoding]::UTF8
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8

Add-Type -AssemblyName System.Drawing
Add-Type -AssemblyName System.Runtime.WindowsRuntime
Add-Type -AssemblyName System.Web.Extensions

$asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'
})[0]

function AwaitOp($WinRtTask, $ResultType) {
  $asTask = $asTaskGeneric.MakeGenericMethod($ResultType)
  $netTask = $asTask.Invoke($null, @($WinRtTask))
  $netTask.Wait(-1) | Out-Null
  return $netTask.Result
}

[Windows.Storage.Streams.InMemoryRandomAccessStream, Windows.Storage.Streams, ContentType=WindowsRuntime] | Out-Null
[Windows.Storage.Streams.DataWriter, Windows.Storage.Streams, ContentType=WindowsRuntime] | Out-Null
[Windows.Graphics.Imaging.BitmapDecoder, Windows.Graphics.Imaging, ContentType=WindowsRuntime] | Out-Null
[Windows.Graphics.Imaging.SoftwareBitmap, Windows.Graphics.Imaging, ContentType=WindowsRuntime] | Out-Null
[Windows.Media.Ocr.OcrEngine, Windows.Media.Ocr, ContentType=WindowsRuntime] | Out-Null
[Windows.Media.Ocr.OcrResult, Windows.Media.Ocr, ContentType=WindowsRuntime] | Out-Null

$ocrEngine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
if (-not $ocrEngine) {
  $lang = [Windows.Globalization.Language]::new('zh-Hans-CN')
  $ocrEngine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage($lang)
}
if (-not $ocrEngine) {
  $avail = [Windows.Media.Ocr.OcrEngine]::AvailableRecognizerLanguages
  if ($avail -and $avail.Count -gt 0) {
    $ocrEngine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage($avail[0])
  }
}

$serializer = New-Object System.Web.Script.Serialization.JavaScriptSerializer
$serializer.MaxJsonLength = 67108864

[Console]::Out.WriteLine('{"ready":true}')
[Console]::Out.Flush()

while ($true) {
  $rawLine = [Console]::In.ReadLine()
  if ($null -eq $rawLine) { break }
  $trimmed = $rawLine.Trim()
  if (-not $trimmed) { continue }

  $reqId = ''
  try {
    $reqObj = $serializer.DeserializeObject($trimmed)
    if ($reqObj -and $reqObj.ContainsKey('id')) {
      $reqId = [string]$reqObj['id']
    }
    if (-not $ocrEngine) {
      $errJson = $serializer.Serialize(@{ id = $reqId; ok = $false; error = 'No OcrEngine available' })
      [Console]::Out.WriteLine($errJson)
      [Console]::Out.Flush()
      continue
    }

    $b64 = if ($reqObj.ContainsKey('base64')) { [string]$reqObj['base64'] } else { '' }
    if (-not $b64) {
      $errJson = $serializer.Serialize(@{ id = $reqId; ok = $false; error = 'Empty base64' })
      [Console]::Out.WriteLine($errJson)
      [Console]::Out.Flush()
      continue
    }

    $bytes = [Convert]::FromBase64String($b64)

    # 低分辨率照片/截图自动 2x 高质量插值放大，显著减少 WinRT OCR 的英文粘连与漏字
    $inMs = New-Object System.IO.MemoryStream(,$bytes)
    $srcImg = [System.Drawing.Image]::FromStream($inMs)
    $origW = [int]$srcImg.Width
    $origH = [int]$srcImg.Height
    $maxSide = [Math]::Max($origW, $origH)
    if ($origW -gt 0 -and $origH -gt 0 -and $maxSide -lt 1600) {
      $scale = if ($maxSide -lt 900) { 2.5 } else { 2.0 }
      $upW = [int][Math]::Round($origW * $scale)
      $upH = [int][Math]::Round($origH * $scale)
      $bmp = New-Object System.Drawing.Bitmap($upW, $upH)
      $g = [System.Drawing.Graphics]::FromImage($bmp)
      $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
      $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
      $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
      $g.DrawImage($srcImg, 0, 0, $upW, $upH)
      $outMs = New-Object System.IO.MemoryStream
      $bmp.Save($outMs, [System.Drawing.Imaging.ImageFormat]::Png)
      $bytes = $outMs.ToArray()
      $outMs.Dispose()
      $g.Dispose()
      $bmp.Dispose()
    }
    $srcImg.Dispose()
    $inMs.Dispose()

    $ras = New-Object Windows.Storage.Streams.InMemoryRandomAccessStream
    $writer = New-Object Windows.Storage.Streams.DataWriter($ras.GetOutputStreamAt(0))
    $writer.WriteBytes($bytes)
    $null = AwaitOp ($writer.StoreAsync()) ([uint32])
    $null = $writer.DetachStream()
    $writer.Dispose()
    $ras.Seek(0)

    $decoder = AwaitOp ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($ras)) ([Windows.Graphics.Imaging.BitmapDecoder])
    $sbmp = AwaitOp ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
    $W = [double]$sbmp.PixelWidth
    $H = [double]$sbmp.PixelHeight
    if ($W -le 0 -or $H -le 0) {
      $ras.Dispose()
      $errJson = $serializer.Serialize(@{ id = $reqId; ok = $false; error = 'Invalid image dimensions' })
      [Console]::Out.WriteLine($errJson)
      [Console]::Out.Flush()
      continue
    }

    $ocrRes = AwaitOp ($ocrEngine.RecognizeAsync($sbmp)) ([Windows.Media.Ocr.OcrResult])
    $ras.Dispose()

    $linesOut = New-Object 'System.Collections.Generic.List[object]'
    foreach ($ln in $ocrRes.Lines) {
      $wordsOut = New-Object 'System.Collections.Generic.List[object]'
      $minX = [double]::PositiveInfinity
      $minY = [double]::PositiveInfinity
      $maxX = 0.0
      $maxY = 0.0

      foreach ($wd in $ln.Words) {
        $r = $wd.BoundingRect
        if ($r.Width -le 0 -or $r.Height -le 0) { continue }
        $wx = [Math]::Max(0.0, [Math]::Min(1.0, [double]$r.X / $W))
        $wy = [Math]::Max(0.0, [Math]::Min(1.0, [double]$r.Y / $H))
        $ww = [Math]::Max(0.0, [Math]::Min(1.0 - $wx, [double]$r.Width / $W))
        $wh = [Math]::Max(0.0, [Math]::Min(1.0 - $wy, [double]$r.Height / $H))
        if ($wx -lt $minX) { $minX = $wx }
        if ($wy -lt $minY) { $minY = $wy }
        if (($wx + $ww) -gt $maxX) { $maxX = $wx + $ww }
        if (($wy + $wh) -gt $maxY) { $maxY = $wy + $wh }
        $wordsOut.Add([ordered]@{
          text = [string]$wd.Text
          box = [ordered]@{
            x = [Math]::Round($wx, 5)
            y = [Math]::Round($wy, 5)
            w = [Math]::Round($ww, 5)
            h = [Math]::Round($wh, 5)
          }
        })
      }

      if ($wordsOut.Count -gt 0 -and -not [double]::IsInfinity($minX)) {
        $linesOut.Add([ordered]@{
          text = [string]$ln.Text
          box = [ordered]@{
            x = [Math]::Round($minX, 5)
            y = [Math]::Round($minY, 5)
            w = [Math]::Round([Math]::Max(0.0, $maxX - $minX), 5)
            h = [Math]::Round([Math]::Max(0.0, $maxY - $minY), 5)
          }
          words = $wordsOut.ToArray()
        })
      }
    }

    $angleVal = 0.0
    if ($null -ne $ocrRes.TextAngle) {
      $angleVal = [Math]::Round([double]$ocrRes.TextAngle, 3)
    }

    $respObj = [ordered]@{
      id = $reqId
      ok = $true
      width = [int]$W
      height = [int]$H
      textAngle = $angleVal
      lines = $linesOut.ToArray()
    }
    $respJson = $respObj | ConvertTo-Json -Compress -Depth 8
    [Console]::Out.WriteLine($respJson)
    [Console]::Out.Flush()
  } catch {
    $errJson = $serializer.Serialize(@{
      id = $reqId
      ok = $false
      error = $_.Exception.Message
    })
    [Console]::Out.WriteLine($errJson)
    [Console]::Out.Flush()
  }
}

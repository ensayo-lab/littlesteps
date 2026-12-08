# Generates the PNG app icons in public/icons from the LittleSteps icon
# (design canvas "LittleSteps & Ensayo Lab: icon ideas", direction B).
# Colours are the light tokens in src/styles.css: paper, highlighter, moss.
# Also writes the Android launcher icons (android/app/src/main/res/mipmap-*).
# Run with: npm run icons
Add-Type -AssemblyName System.Drawing
$out = Join-Path $PSScriptRoot '..\public\icons'
New-Item -ItemType Directory -Force $out | Out-Null

# $kind: 'square' (full-bleed paper), 'round' (paper circle) or 'foreground'
# (Android adaptive icon: transparent 108 dp layer; the phone shows the middle
# 72 dp, so the icon's 120-unit grid is fitted into that middle part).
function New-Icon([int]$size, [string]$path, [string]$kind = 'square') {
  $bmp = New-Object System.Drawing.Bitmap $size, $size
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = 'AntiAlias'
  $paper = [System.Drawing.Color]::FromArgb(0xF6, 0xF7, 0xF4)
  $highlighter = [System.Drawing.Color]::FromArgb(0xF5, 0xD7, 0x6E)
  $moss = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(0x2F, 0x5F, 0x4F))
  if ($kind -eq 'square') {
    # Full-bleed paper, so the same file works as a maskable icon (the phone adds its own corners).
    $g.Clear($paper)
  } elseif ($kind -eq 'round') {
    $g.Clear([System.Drawing.Color]::Transparent)
    $paperBrush = New-Object System.Drawing.SolidBrush $paper
    $g.FillEllipse($paperBrush, 0, 0, $size, $size)
    $paperBrush.Dispose()
  } else {
    $g.Clear([System.Drawing.Color]::Transparent)
    $g.TranslateTransform($size * 18 / 108.0, $size * 18 / 108.0)
    $size = [int]($size * 72 / 108.0)
  }
  # Drawn on a 120-unit grid. The mark is centred and scaled to 80%, so it stays
  # inside Android's safe zone (the middle 80% circle) when the icon is masked.
  $g.ScaleTransform($size / 120.0, $size / 120.0)
  $g.TranslateTransform(60, 60)
  $g.ScaleTransform(0.8, 0.8)
  $g.TranslateTransform(-56, -64)
  # The steps already taken, on the highlighter.
  $pen = New-Object System.Drawing.Pen $highlighter, 20
  $pen.StartCap = 'Round'; $pen.EndCap = 'Round'
  $g.DrawLine($pen, 22, 90, 64, 60)
  foreach ($d in @(@(24, 88, 5), @(42, 76, 6.5), @(62, 61, 8.5), @(88, 40, 12))) {
    $r = $d[2]
    $g.FillEllipse($moss, $d[0] - $r, $d[1] - $r, 2 * $r, 2 * $r)
  }
  $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
  $pen.Dispose(); $moss.Dispose(); $g.Dispose(); $bmp.Dispose()
}

New-Icon 192 (Join-Path $out 'icon-192.png')
New-Icon 512 (Join-Path $out 'icon-512.png')
New-Icon 180 (Join-Path $out 'apple-touch-icon.png')

# Android (native app): launcher 48 dp, adaptive foreground 108 dp, per density.
$res = Join-Path $PSScriptRoot '..\android\app\src\main\res'
if (Test-Path $res) {
  foreach ($d in @(@('mdpi', 1), @('hdpi', 1.5), @('xhdpi', 2), @('xxhdpi', 3), @('xxxhdpi', 4))) {
    $dir = Join-Path $res ('mipmap-' + $d[0])
    New-Item -ItemType Directory -Force $dir | Out-Null
    New-Icon ([int](48 * $d[1])) (Join-Path $dir 'ic_launcher.png')
    New-Icon ([int](48 * $d[1])) (Join-Path $dir 'ic_launcher_round.png') 'round'
    New-Icon ([int](108 * $d[1])) (Join-Path $dir 'ic_launcher_foreground.png') 'foreground'
  }
}

Add-Type -AssemblyName System.Drawing

$srcPath = "C:\Users\USER\Desktop\KONSEPT_IKON_3_BOSS_SWARM.jpg"
$resBase = "C:\Users\USER\Desktop\Projeler\YEPİSYENİ\android\app\src\main\res"

$src = [System.Drawing.Bitmap]::FromFile($srcPath)

$densities = @(
    @{ Name = "mipmap-mdpi"; Size = 48; FgSize = 108 },
    @{ Name = "mipmap-hdpi"; Size = 72; FgSize = 162 },
    @{ Name = "mipmap-xhdpi"; Size = 96; FgSize = 216 },
    @{ Name = "mipmap-xxhdpi"; Size = 144; FgSize = 324 },
    @{ Name = "mipmap-xxxhdpi"; Size = 192; FgSize = 432 }
)

function Save-Resized($source, $targetWidth, $targetHeight, $outPath) {
    $bmp = New-Object System.Drawing.Bitmap($targetWidth, $targetHeight)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    
    $g.DrawImage($source, (New-Object System.Drawing.Rectangle(0, 0, $targetWidth, $targetHeight)), 0, 0, $source.Width, $source.Height, [System.Drawing.GraphicsUnit]::Pixel)
    $bmp.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $g.Dispose()
    $bmp.Dispose()
}

function Save-Round($source, $targetSize, $outPath) {
    $bmp = New-Object System.Drawing.Bitmap($targetSize, $targetSize)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality

    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $path.AddEllipse(0, 0, $targetSize, $targetSize)
    $g.SetClip($path)

    $g.DrawImage($source, (New-Object System.Drawing.Rectangle(0, 0, $targetSize, $targetSize)), 0, 0, $source.Width, $source.Height, [System.Drawing.GraphicsUnit]::Pixel)
    $bmp.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $path.Dispose()
    $g.Dispose()
    $bmp.Dispose()
}

foreach ($d in $densities) {
    $dir = Join-Path $resBase $d.Name
    if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Path $dir -Force | Out-Null }

    # ic_launcher.png
    $launcherPath = Join-Path $dir "ic_launcher.png"
    Save-Resized $src $d.Size $d.Size $launcherPath
    Write-Host "Generated: $launcherPath ($($d.Size)x$($d.Size))"

    # ic_launcher_round.png
    $roundPath = Join-Path $dir "ic_launcher_round.png"
    Save-Round $src $d.Size $roundPath
    Write-Host "Generated: $roundPath (Round $($d.Size)x$($d.Size))"

    # ic_launcher_foreground.png
    $fgPath = Join-Path $dir "ic_launcher_foreground.png"
    Save-Resized $src $d.FgSize $d.FgSize $fgPath
    Write-Host "Generated: $fgPath (FG $($d.FgSize)x$($d.FgSize))"
}

$src.Dispose()
Write-Host "All Android mipmap icons generated successfully!"

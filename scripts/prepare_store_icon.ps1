Add-Type -AssemblyName System.Drawing

$srcPath = "C:\Users\USER\Desktop\KONSEPT_IKON_3_BOSS_SWARM.jpg"
$destPath = "C:\Users\USER\Desktop\icon_512x512_concept3_boss_swarm.png"
$destRepoPath = "C:\Users\USER\Desktop\Projeler\YEPİSYENİ\play_store_assets\icon_512x512_concept3_boss_swarm.png"
$destArtifactPath = "C:\Users\USER\.gemini\antigravity\brain\f3ae10c4-b5fe-4a26-8451-249ddb47403c\icon_512x512_concept3_boss_swarm.png"

$src = [System.Drawing.Bitmap]::FromFile($srcPath)
Write-Host "Original Image Dimensions: $($src.Width) x $($src.Height)"

$targetSize = 512
$dest = New-Object System.Drawing.Bitmap($targetSize, $targetSize)
$graphics = [System.Drawing.Graphics]::FromImage($dest)

$graphics.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
$graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
$graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality

# Background color matching deep space void
$bgColor = [System.Drawing.Color]::FromArgb(255, 7, 11, 25)
$brush = New-Object System.Drawing.SolidBrush($bgColor)
$graphics.FillRectangle($brush, 0, 0, $targetSize, $targetSize)

# Scale artwork slightly (92% size: 472x472 centered, leaving 20px padding)
# so squircle corners (102px radius) don't cut off thruster plumes or wingtips
$scaledSize = 472
$offset = [int](($targetSize - $scaledSize) / 2)

$destRect = New-Object System.Drawing.Rectangle($offset, $offset, $scaledSize, $scaledSize)
$graphics.DrawImage($src, $destRect, 0, 0, $src.Width, $src.Height, [System.Drawing.GraphicsUnit]::Pixel)

# Also create a version with 1:1 direct 512x512 fit
$destFull = New-Object System.Drawing.Bitmap($targetSize, $targetSize)
$gFull = [System.Drawing.Graphics]::FromImage($destFull)
$gFull.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
$gFull.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$gFull.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
$gFull.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
$gFull.DrawImage($src, (New-Object System.Drawing.Rectangle(0, 0, $targetSize, $targetSize)), 0, 0, $src.Width, $src.Height, [System.Drawing.GraphicsUnit]::Pixel)

# Save
$dest.Save($destPath, [System.Drawing.Imaging.ImageFormat]::Png)
$dest.Save($destRepoPath, [System.Drawing.Imaging.ImageFormat]::Png)
$dest.Save($destArtifactPath, [System.Drawing.Imaging.ImageFormat]::Png)

$fullPath = "C:\Users\USER\Desktop\icon_512x512_concept3_boss_swarm_fullbleed.png"
$destFull.Save($fullPath, [System.Drawing.Imaging.ImageFormat]::Png)

$graphics.Dispose()
$gFull.Dispose()
$dest.Dispose()
$destFull.Dispose()
$src.Dispose()
$brush.Dispose()

Write-Host "Production icons generated successfully!"
Get-Item $destPath | Select-Object FullName, Length
Get-Item $fullPath | Select-Object FullName, Length

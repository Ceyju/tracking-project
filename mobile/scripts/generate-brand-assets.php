<?php

declare(strict_types=1);

$assets = dirname(__DIR__).DIRECTORY_SEPARATOR.'assets'.DIRECTORY_SEPARATOR.'images'.DIRECTORY_SEPARATOR;

function canvas(bool $transparent = false): GdImage
{
    $image = imagecreatetruecolor(1024, 1024);
    imagealphablending($image, true);
    imagesavealpha($image, true);
    $background = $transparent ? imagecolorallocatealpha($image, 0, 0, 0, 127) : imagecolorallocate($image, 7, 25, 24);
    imagefill($image, 0, 0, $background);

    return $image;
}

function drawMark(GdImage $image, bool $monochrome = false): void
{
    $paper = imagecolorallocate($image, 242, 230, 204);
    $console = imagecolorallocate($image, 7, 25, 24);
    $signal = imagecolorallocate($image, 34, 184, 203);
    $white = imagecolorallocate($image, 255, 255, 255);
    if ($monochrome) {
        imagefilledpolygon($image, [230, 760, 230, 270, 350, 270, 512, 474, 674, 270, 794, 270, 794, 760, 652, 760, 652, 506, 512, 674, 372, 506, 372, 760], $white);
        return;
    }

    imagefilledrectangle($image, 108, 108, 916, 916, $paper);
    imagesetthickness($image, 30);
    imagerectangle($image, 108, 108, 916, 916, $console);
    imagefilledpolygon($image, [230, 760, 230, 270, 350, 270, 512, 474, 674, 270, 794, 270, 794, 760, 652, 760, 652, 506, 512, 674, 372, 506, 372, 760], $console);
    imagesetthickness($image, 60);
    imageline($image, 800, 155, 800, 382, $signal);
    imageline($image, 800, 382, 574, 382, $signal);
}

function saveResized(GdImage $source, string $path, int $size): void
{
    $target = imagecreatetruecolor($size, $size);
    imagealphablending($target, false);
    imagesavealpha($target, true);
    imagecopyresampled($target, $source, 0, 0, 0, 0, $size, $size, 1024, 1024);
    imagepng($target, $path, 9);
    imagedestroy($target);
}

$icon = canvas();
drawMark($icon);
saveResized($icon, $assets.'icon.png', 1024);
saveResized($icon, $assets.'favicon.png', 64);
imagedestroy($icon);

$foreground = canvas(true);
drawMark($foreground);
saveResized($foreground, $assets.'android-icon-foreground.png', 1024);
saveResized($foreground, $assets.'splash-icon.png', 1024);
imagedestroy($foreground);

$background = canvas();
saveResized($background, $assets.'android-icon-background.png', 1024);
imagedestroy($background);

$monochrome = canvas(true);
drawMark($monochrome, true);
saveResized($monochrome, $assets.'android-icon-monochrome.png', 1024);
imagedestroy($monochrome);

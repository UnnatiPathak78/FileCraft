import uuid
from pathlib import Path

from fastapi import HTTPException
from PIL import Image, ImageOps, UnidentifiedImageError

from app.utils.file_utils import CONVERTED_DIR


def compress_image(input_path: Path, quality: int = 70) -> Path:
    try:
        img = Image.open(input_path)
        img = ImageOps.exif_transpose(img)  # keep correct orientation
    except UnidentifiedImageError:
        raise HTTPException(status_code=400, detail="Corrupt or invalid image")

    ext = input_path.suffix.lower()
    output_path = CONVERTED_DIR / f"{uuid.uuid4().hex}{ext}"

    if ext in (".jpg", ".jpeg"):
        img = img.convert("RGB")
        img.save(output_path, "JPEG", quality=quality, optimize=True)
    elif ext == ".webp":
        img.save(output_path, "WEBP", quality=quality)
    else:  
        if img.mode in ("RGB", "RGBA"):
            img = img.quantize(colors=256 if quality > 50 else 128)
        img.save(output_path, "PNG", optimize=True)

    return output_path



FORMAT_MAP = {
    "jpg": ("JPEG", ".jpg"),
    "jpeg": ("JPEG", ".jpg"),
    "png": ("PNG", ".png"),
    "webp": ("WEBP", ".webp"),
}


def convert_image(input_path: Path, target_format: str) -> Path:
    target_format = target_format.lower().strip(".")
    if target_format not in FORMAT_MAP:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported target format. Choose: {', '.join(FORMAT_MAP)}",
        )

    pil_format, new_ext = FORMAT_MAP[target_format]

    try:
        img = Image.open(input_path)
        img = ImageOps.exif_transpose(img)  
    except UnidentifiedImageError:
        raise HTTPException(status_code=400, detail="Corrupt or invalid image")

    # JPEG has no transparency, so place transparent images on a white background
    if pil_format == "JPEG":
        if img.mode in ("RGBA", "LA", "P"):
            img = img.convert("RGBA")
            background = Image.new("RGB", img.size, (255, 255, 255))
            background.paste(img, mask=img.split()[-1])
            img = background
        else:
            img = img.convert("RGB")

    output_path = CONVERTED_DIR / f"{uuid.uuid4().hex}{new_ext}"
    img.save(output_path, pil_format, quality=90)
    return output_path
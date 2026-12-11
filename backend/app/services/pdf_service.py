import shutil
import uuid
import zipfile
from pathlib import Path
from typing import List

import pymupdf
from fastapi import HTTPException

from app.utils.file_utils import CONVERTED_DIR

MAX_PDF_PAGES = 50

COMPRESS_LEVELS = {
    # level: (dpi_threshold, dpi_target, jpeg_quality)
    "low": (200, 150, 80),
    "medium": (150, 110, 60),
    "high": (110, 72, 40),
}


def _open_pdf(path: Path):
    try:
        doc = pymupdf.open(path)
    except Exception:
        raise HTTPException(status_code=400, detail="Corrupt or invalid PDF")
    if doc.needs_pass:
        raise HTTPException(status_code=400, detail="Password-protected PDFs are not supported")
    return doc


def images_to_pdf(image_paths: List[Path]) -> Path:
    doc = pymupdf.open()
    try:
        for p in image_paths:
            img = pymupdf.open(p)
            doc.insert_pdf(pymupdf.open("pdf", img.convert_to_pdf()))
    except Exception:
        raise HTTPException(status_code=400, detail="One of the images is corrupt or invalid")

    output_path = CONVERTED_DIR / f"{uuid.uuid4().hex}.pdf"
    doc.save(output_path)
    doc.close()
    return output_path


def pdf_to_images(input_path: Path, image_format: str = "png", dpi: int = 150) -> Path:
    fmt = image_format.lower().strip(".")
    if fmt not in ("png", "jpg", "jpeg"):
        raise HTTPException(status_code=400, detail="Format must be png or jpg")
    ext = ".jpg" if fmt in ("jpg", "jpeg") else ".png"

    doc = _open_pdf(input_path)
    if doc.page_count > MAX_PDF_PAGES:
        raise HTTPException(status_code=400, detail=f"PDF has too many pages (max {MAX_PDF_PAGES})")

    zoom = dpi / 72
    matrix = pymupdf.Matrix(zoom, zoom)
    base = uuid.uuid4().hex
    page_files = []

    for i, page in enumerate(doc, start=1):
        pix = page.get_pixmap(matrix=matrix, alpha=False)
        out = CONVERTED_DIR / f"{base}_page{i}{ext}"
        pix.save(out)
        page_files.append(out)
    doc.close()

    # Single page: return the image directly
    if len(page_files) == 1:
        return page_files[0]

    # Multiple pages: bundle into a ZIP
    zip_path = CONVERTED_DIR / f"{base}.zip"
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as z:
        for f in page_files:
            z.write(f, arcname=f.name)
            f.unlink()
    return zip_path

def compress_pdf(input_path: Path, level: str = "medium") -> Path:
    if level not in COMPRESS_LEVELS:
        raise HTTPException(status_code=400, detail="Level must be low, medium or high")
    threshold, target, quality = COMPRESS_LEVELS[level]

    doc = _open_pdf(input_path)  # <-- this was missing
    output_path = CONVERTED_DIR / f"{uuid.uuid4().hex}.pdf"

    try:
        try:
            doc.rewrite_images(
                dpi_threshold=threshold,
                dpi_target=target,
                quality=quality,
            )
        except AttributeError:
            # Older PyMuPDF without rewrite_images: structural compression only
            pass

        doc.save(output_path, garbage=4, deflate=True, clean=True)
    except Exception as e:
        output_path.unlink(missing_ok=True)
        raise HTTPException(status_code=500, detail=f"PDF compression failed: {e}")
    finally:
        doc.close()

    # If compression made it bigger, give back the original
    if output_path.stat().st_size >= input_path.stat().st_size:
        shutil.copy(input_path, output_path)

    return output_path
import uuid
from pathlib import Path
from typing import Optional

from fastapi import HTTPException, UploadFile

BASE_DIR = Path(__file__).resolve().parent.parent.parent

UPLOAD_DIR = BASE_DIR / "uploads"
CONVERTED_DIR = BASE_DIR / "converted"

UPLOAD_DIR.mkdir(exist_ok=True)
CONVERTED_DIR.mkdir(exist_ok=True)

DEFAULT_MAX_FILE_SIZE = 20 * 1024 * 1024  # 20 MB for normal operations
CHUNK_SIZE = 1024 * 1024  # 1 MB

IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
PDF_EXTENSIONS = {".pdf"}


async def save_upload(
    file: UploadFile,
    allowed_extensions: set[str],
    max_size: Optional[int] = DEFAULT_MAX_FILE_SIZE,  # None = no limit
) -> Path:
    ext = Path(file.filename or "").suffix.lower()

    if ext not in allowed_extensions:
        raise HTTPException(
            status_code=415,
            detail=f"Unsupported file type. Allowed: {', '.join(sorted(allowed_extensions))}",
        )

    path = UPLOAD_DIR / f"{uuid.uuid4().hex}{ext}"
    size = 0

    try:
        with open(path, "wb") as f:
            while chunk := await file.read(CHUNK_SIZE):
                size += len(chunk)
                if max_size is not None and size > max_size:
                    raise HTTPException(
                        status_code=413,
                        detail=f"File too large (max {max_size // (1024 * 1024)} MB)",
                    )
                f.write(chunk)
    except HTTPException:
        path.unlink(missing_ok=True)
        raise
    except Exception:
        path.unlink(missing_ok=True)
        raise HTTPException(status_code=500, detail="Failed to save upload")

    if size == 0:
        path.unlink(missing_ok=True)
        raise HTTPException(status_code=400, detail="Empty file")

    return path
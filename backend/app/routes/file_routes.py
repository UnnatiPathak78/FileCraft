from pathlib import Path
from typing import List

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.file_model import File as FileModel
from app.services.file_service import save_record
from app.services.image_service import compress_image, convert_image
from app.services.pdf_service import compress_pdf, images_to_pdf, pdf_to_images
from app.utils.file_utils import (
    CONVERTED_DIR,
    IMAGE_EXTENSIONS,
    PDF_EXTENSIONS,
    save_upload,
)

router = APIRouter()


def _result(db: Session, original_name: str, output_path: Path, operation: str) -> dict:
    # matches your save_record(db, original_name, output_path, operation)
    save_record(db, original_name, output_path, operation)
    return {
        "message": f"{operation} successful",
        "original_name": original_name,
        "filename": output_path.name,
        "download_url": f"/api/download/{output_path.name}",
    }


@router.post("/compress-image")
async def compress_image_endpoint(
    file: UploadFile = File(...),
    quality: int = Form(70),
    db: Session = Depends(get_db),
):
    if not 1 <= quality <= 100:
        raise HTTPException(status_code=400, detail="Quality must be between 1 and 100")

    input_path = await save_upload(file, IMAGE_EXTENSIONS)
    try:
        output_path = compress_image(input_path, quality)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Compression failed: {e}")

    return _result(db, file.filename or input_path.name, output_path, "compress-image")


@router.post("/convert-image")
async def convert_image_endpoint(
    file: UploadFile = File(...),
    target_format: str = Form(...),
    db: Session = Depends(get_db),
):
    target_format = target_format.lower().lstrip(".")
    if f".{target_format}" not in IMAGE_EXTENSIONS:
        allowed = ", ".join(sorted(e.lstrip(".") for e in IMAGE_EXTENSIONS))
        raise HTTPException(status_code=400, detail=f"Unsupported target format. Allowed: {allowed}")

    input_path = await save_upload(file, IMAGE_EXTENSIONS)
    try:
        output_path = convert_image(input_path, target_format)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Conversion failed: {e}")

    return _result(db, file.filename or input_path.name, output_path, "convert-image")


@router.post("/compress-pdf")
async def compress_pdf_endpoint(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    # input_path = await save_upload(file, PDF_EXTENSIONS)
    input_path = await save_upload(file, PDF_EXTENSIONS, max_size=500 * 1024 * 1024)    
    try:
        output_path = compress_pdf(input_path)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"PDF compression failed: {e}")

    return _result(db, file.filename or input_path.name, output_path, "compress-pdf")


@router.post("/images-to-pdf")
async def images_to_pdf_endpoint(
    files: List[UploadFile] = File(...),
    db: Session = Depends(get_db),
):
    if not files:
        raise HTTPException(status_code=400, detail="No files uploaded")

    input_paths = [await save_upload(f, IMAGE_EXTENSIONS) for f in files]
    try:
        output_path = images_to_pdf(input_paths)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Images to PDF failed: {e}")

    return _result(db, files[0].filename or input_paths[0].name, output_path, "images-to-pdf")


@router.post("/pdf-to-images")
async def pdf_to_images_endpoint(
    file: UploadFile = File(...),
    db:     Session = Depends(get_db),
):
    # input_path = await save_upload(file, PDF_EXTENSIONS)
    input_path = await save_upload(file, PDF_EXTENSIONS, max_size=500 * 1024 * 1024)
    try:
        output_path = pdf_to_images(input_path)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"PDF to images failed: {e}")

    return _result(db, file.filename or input_path.name, output_path, "pdf-to-images")


@router.get("/download/{filename}")
def download_file(filename: str):
    safe_name = Path(filename).name  # blocks ../ path traversal
    file_path = CONVERTED_DIR / safe_name

    if not file_path.is_file():
        raise HTTPException(status_code=404, detail="File not found")

    return FileResponse(file_path, filename=safe_name)


@router.get("/files")
def list_files(db: Session = Depends(get_db)):
    records = db.query(FileModel).order_by(FileModel.id.desc()).limit(50).all()
    return [
        {
            "id": r.id,
            "original_name": r.original_name,
            "stored_name": r.stored_name,
            "file_type": r.file_type,
            "file_size": r.file_size,
            "operation": r.operation,
            "status": r.status,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in records
    ]
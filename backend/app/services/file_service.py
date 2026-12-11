from pathlib import Path

from sqlalchemy.orm import Session

from app.models.file_model import File as FileModel


def save_record(
    db: Session,
    original_name: str,
    output_path: Path,
    operation: str,
) -> FileModel:
    record = FileModel(
        original_name=original_name,
        stored_name=output_path.name,
        file_path=str(output_path),
        file_type=output_path.suffix.lstrip("."),
        file_size=output_path.stat().st_size,
        operation=operation,
        status="completed",
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record
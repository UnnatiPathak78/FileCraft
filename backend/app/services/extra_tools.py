from fastapi import APIRouter, HTTPException, Request
from starlette.concurrency import run_in_threadpool

from app.services import tools_service as svc
from app.utils.file_utils import IMAGE_EXTENSIONS, PDF_EXTENSIONS, save_upload

router = APIRouter(prefix="/api")

PDF, IMG = PDF_EXTENSIONS, IMAGE_EXTENSIONS
WORD, EXCEL, PPT = {".doc", ".docx"}, {".xls", ".xlsx"}, {".ppt", ".pptx"}
MAX_BYTES = 200 * 1024 * 1024

# tool id -> how to run it. `o` holds the text options sent by the frontend.
TOOLS = {
    "merge-pdf": dict(field="files", exts=PDF, multi=True, msg="PDFs merged", run=lambda p, o: svc.merge_pdfs(p)),
    "split-pdf": dict(field="file", exts=PDF, msg="PDF split (ZIP)", run=lambda p, o: svc.split_pdf(p, o.get("ranges", ""))),
    "extract-pages": dict(field="file", exts=PDF, msg="Pages extracted", run=lambda p, o: svc.extract_pages(p, o.get("pages", ""))),
    "remove-pages": dict(field="file", exts=PDF, msg="Pages removed", run=lambda p, o: svc.remove_pages(p, o.get("pages", ""))),
    "rotate-pdf": dict(field="file", exts=PDF, msg="PDF rotated", run=lambda p, o: svc.rotate_pdf(p, o.get("angle", "90"), o.get("pages", ""))),
    "add-page-numbers": dict(field="file", exts=PDF, msg="Page numbers added", run=lambda p, o: svc.add_page_numbers(p, o.get("position", "center"))),
    "add-watermark": dict(field="file", exts=PDF, msg="Watermark added", run=lambda p, o: svc.add_watermark(p, o.get("text", ""), o.get("opacity", "30"))),
    "protect-pdf": dict(field="file", exts=PDF, msg="PDF protected", run=lambda p, o: svc.protect_pdf(p, o.get("password", ""))),
    "unlock-pdf": dict(field="file", exts=PDF, msg="PDF unlocked", run=lambda p, o: svc.unlock_pdf(p, o.get("password", ""))),
    "word-to-pdf": dict(field="file", exts=WORD, msg="Converted to PDF", run=lambda p, o: svc.office_to_pdf(p)),
    "excel-to-pdf": dict(field="file", exts=EXCEL, msg="Converted to PDF", run=lambda p, o: svc.office_to_pdf(p)),
    "powerpoint-to-pdf": dict(field="file", exts=PPT, msg="Converted to PDF", run=lambda p, o: svc.office_to_pdf(p)),
    "pdf-to-word": dict(field="file", exts=PDF, msg="Converted to Word", run=lambda p, o: svc.pdf_to_word(p)),
    "pdf-to-excel": dict(field="file", exts=PDF, msg="Converted to Excel", run=lambda p, o: svc.pdf_to_excel(p)),
    "pdf-to-powerpoint": dict(field="file", exts=PDF, msg="Converted to PowerPoint", run=lambda p, o: svc.pdf_to_powerpoint(p)),
    "resize-image": dict(field="file", exts=IMG, msg="Image resized", run=lambda p, o: svc.resize_image(p, o.get("scale", "50"))),
}


def done(out, original_name: str, operation: str, message: str):
    # TODO: insert a File row here (original_name, stored_name=out.name, file_path,
    # file_size, operation) exactly like your existing routes, so History shows it.
    return {"message": message, "download_url": f"/api/download/{out.name}"}


@router.post("/{tool_id}")
async def run_tool(tool_id: str, request: Request):
    cfg = TOOLS.get(tool_id)
    if not cfg:
        raise HTTPException(404, "Unknown tool")

    form = await request.form()
    uploads = form.getlist(cfg["field"])
    if not uploads:
        raise HTTPException(400, "No file received")
    opts = {k: v for k, v in form.items() if isinstance(v, str)}

    paths = []
    try:
        for u in uploads:
            paths.append(await save_upload(u, cfg["exts"], max_size=MAX_BYTES))
        arg = paths if cfg.get("multi") else paths[0]
        out = await run_in_threadpool(cfg["run"], arg, opts)
    finally:
        for p in paths:
            p.unlink(missing_ok=True)

    return done(out, uploads[0].filename, tool_id, cfg["msg"])
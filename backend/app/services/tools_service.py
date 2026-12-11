import shutil
import subprocess
import uuid
import zipfile
from pathlib import Path
from typing import List

import pymupdf
from fastapi import HTTPException

from app.utils.file_utils import CONVERTED_DIR

MAX_PAGES = 50
SOFFICE = (
    shutil.which("soffice")
    or shutil.which("libreoffice")
    or r"C:\Program Files\LibreOffice\program\soffice.exe"
)


def _out(ext: str) -> Path:
    return CONVERTED_DIR / f"{uuid.uuid4().hex}{ext}"


def _open(path: Path, password: str | None = None):
    try:
        doc = pymupdf.open(path)
    except Exception:
        raise HTTPException(400, "Corrupt or invalid PDF")
    if doc.needs_pass and not (password and doc.authenticate(password)):
        doc.close()
        raise HTTPException(400, "This PDF is password-protected")
    return doc


def parse_pages(spec: str, total: int) -> List[int]:
    """'1-3,5' -> [0, 1, 2, 4] (0-based, validated)."""
    pages: List[int] = []
    try:
        for part in spec.replace(" ", "").split(","):
            if not part:
                continue
            if "-" in part:
                a, b = part.split("-", 1)
                pages.extend(range(int(a) - 1, (int(b) if b else total)))
            else:
                pages.append(int(part) - 1)
    except ValueError:
        raise HTTPException(400, "Enter pages like 1-3,5")
    if not pages or any(p < 0 or p >= total for p in pages):
        raise HTTPException(400, f"Pages must be between 1 and {total}")
    return pages


# ---------- Organize ----------
def merge_pdfs(paths: List[Path]) -> Path:
    if len(paths) < 2:
        raise HTTPException(400, "Add at least two PDFs to merge")
    out = pymupdf.open()
    try:
        for p in paths:
            with _open(p) as d:
                out.insert_pdf(d)
        o = _out(".pdf")
        out.save(o, garbage=3, deflate=True)
        return o
    finally:
        out.close()


def split_pdf(path: Path, ranges: str = "") -> Path:
    with _open(path) as doc:
        n = doc.page_count
        parts = (
            [parse_pages(r, n) for r in ranges.split(",") if r.strip()]
            if ranges.strip()
            else [[i] for i in range(n)]
        )
        zp = _out(".zip")
        with zipfile.ZipFile(zp, "w", zipfile.ZIP_DEFLATED) as z:
            for i, pages in enumerate(parts, 1):
                part = pymupdf.open()
                for p in pages:
                    part.insert_pdf(doc, from_page=p, to_page=p)
                z.writestr(f"part_{i}.pdf", part.tobytes(garbage=3, deflate=True))
                part.close()
        return zp


def extract_pages(path: Path, pages: str) -> Path:
    with _open(path) as doc:
        doc.select(parse_pages(pages, doc.page_count))
        o = _out(".pdf")
        doc.save(o, garbage=3, deflate=True)
        return o


def remove_pages(path: Path, pages: str) -> Path:
    with _open(path) as doc:
        drop = set(parse_pages(pages, doc.page_count))
        keep = [i for i in range(doc.page_count) if i not in drop]
        if not keep:
            raise HTTPException(400, "You can't remove every page")
        doc.select(keep)
        o = _out(".pdf")
        doc.save(o, garbage=3, deflate=True)
        return o


def rotate_pdf(path: Path, angle: str = "90", pages: str = "") -> Path:
    with _open(path) as doc:
        idx = parse_pages(pages, doc.page_count) if pages.strip() else range(doc.page_count)
        for i in idx:
            pg = doc[i]
            pg.set_rotation((pg.rotation + int(angle)) % 360)
        o = _out(".pdf")
        doc.save(o, garbage=3, deflate=True)
        return o


# ---------- Edit ----------
def add_page_numbers(path: Path, position: str = "center") -> Path:
    with _open(path) as doc:
        n = doc.page_count
        for i, pg in enumerate(doc, 1):
            w, h = pg.rect.width, pg.rect.height
            x = {"left": 36, "center": w / 2 - 15, "right": w - 70}.get(position, w / 2 - 15)
            pg.insert_text((x, h - 24), f"{i} / {n}", fontsize=10, color=(0.25, 0.25, 0.25))
        o = _out(".pdf")
        doc.save(o, garbage=3, deflate=True)
        return o


def add_watermark(path: Path, text: str, opacity: str = "30") -> Path:
    text = text.strip()
    if not text or len(text) > 40:
        raise HTTPException(400, "Enter watermark text (up to 40 characters)")
    with _open(path) as doc:
        for pg in doc:
            c = pg.rect.center
            pos = pymupdf.Point(c.x - len(text) * 15, c.y)
            pg.insert_text(
                pos, text, fontsize=60, color=(0.5, 0.5, 0.5),
                fill_opacity=int(opacity) / 100, morph=(c, pymupdf.Matrix(45)),
            )
        o = _out(".pdf")
        doc.save(o, garbage=3, deflate=True)
        return o


# ---------- Security ----------
def protect_pdf(path: Path, password: str) -> Path:
    if len(password) < 4:
        raise HTTPException(400, "Password must be at least 4 characters")
    with _open(path) as doc:
        o = _out(".pdf")
        doc.save(o, encryption=pymupdf.PDF_ENCRYPT_AES_256, user_pw=password, owner_pw=password)
        return o


def unlock_pdf(path: Path, password: str) -> Path:
    with _open(path, password) as doc:
        o = _out(".pdf")
        doc.save(o, encryption=pymupdf.PDF_ENCRYPT_NONE)
        return o


# ---------- Office <-> PDF ----------
def office_to_pdf(path: Path) -> Path:
    """Word / Excel / PowerPoint -> PDF using LibreOffice (must be installed)."""
    work = CONVERTED_DIR / uuid.uuid4().hex
    work.mkdir()
    try:
        r = subprocess.run(
            [SOFFICE, f"-env:UserInstallation={work.as_uri()}/profile", "--headless",
             "--convert-to", "pdf", "--outdir", str(work), str(path)],
            capture_output=True, timeout=180,
        )
        pdfs = list(work.glob("*.pdf"))
        if r.returncode != 0 or not pdfs:
            raise HTTPException(500, "Conversion failed. Check the file opens normally.")
        o = _out(".pdf")
        shutil.move(str(pdfs[0]), o)
        return o
    except (FileNotFoundError, subprocess.TimeoutExpired):
        raise HTTPException(500, "LibreOffice is not installed or took too long")
    finally:
        shutil.rmtree(work, ignore_errors=True)


def pdf_to_word(path: Path) -> Path:
    from pdf2docx import Converter

    o = _out(".docx")
    cv = Converter(str(path))
    try:
        cv.convert(str(o))
    except Exception:
        raise HTTPException(400, "Could not convert this PDF to Word")
    finally:
        cv.close()
    return o


def pdf_to_excel(path: Path) -> Path:
    import pdfplumber
    from openpyxl import Workbook

    wb = Workbook()
    wb.remove(wb.active)
    with pdfplumber.open(path) as pdf:
        for i, pg in enumerate(pdf.pages[:MAX_PAGES], 1):
            for j, table in enumerate(pg.extract_tables(), 1):
                ws = wb.create_sheet(f"p{i}_t{j}"[:31])
                for row in table:
                    ws.append([c or "" for c in row])
    if not wb.sheetnames:
        raise HTTPException(400, "No tables were found in this PDF")
    o = _out(".xlsx")
    wb.save(o)
    return o


def pdf_to_powerpoint(path: Path, dpi: int = 150) -> Path:
    from pptx import Presentation
    from pptx.util import Emu

    prs = Presentation()
    with _open(path) as doc:
        if doc.page_count > MAX_PAGES:
            raise HTTPException(400, f"PDF has too many pages (max {MAX_PAGES})")
        r = doc[0].rect
        prs.slide_width, prs.slide_height = Emu(int(r.width * 12700)), Emu(int(r.height * 12700))
        for pg in doc:
            img = _out(".png")
            pg.get_pixmap(matrix=pymupdf.Matrix(dpi / 72, dpi / 72)).save(img)
            slide = prs.slides.add_slide(prs.slide_layouts[6])
            slide.shapes.add_picture(str(img), 0, 0, prs.slide_width, prs.slide_height)
            img.unlink()
    o = _out(".pptx")
    prs.save(o)
    return o


# ---------- Images ----------
def resize_image(path: Path, scale: str = "50") -> Path:
    from PIL import Image

    s = max(1, min(100, int(scale))) / 100
    with Image.open(path) as im:
        im2 = im.resize((max(1, int(im.width * s)), max(1, int(im.height * s))), Image.LANCZOS)
        ext = path.suffix.lower()
        if ext in (".jpg", ".jpeg") and im2.mode in ("RGBA", "P"):
            im2 = im2.convert("RGB")
        o = _out(ext)
        im2.save(o)
        return o
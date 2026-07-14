"""
Document extraction service.

Text Extraction:
  - PDF:  pdfplumber (handles multi-column layouts + table → Markdown conversion)
  - DOCX: python-docx

Image Extraction & Captioning (Multimodal):
  - PDF:  PyMuPDF (fitz) extracts embedded raster images per page.
          Images < 100×100 px are skipped (logos, icons, bullets).
          Each qualifying image is sent to Gemini Flash vision for a
          financial-analyst caption, then injected inline as:
              [IMAGE {n}: {caption}]
  - DOCX: python-docx image parts extracted from the package, same
          captioning pipeline applied.

The captions become plain text and flow through the existing chunker
and embedding pipeline without any changes to RAG or retrieval.

Graceful degradation: any image that fails to caption is silently
skipped — it never blocks the upload.
"""
import io
import os
from pathlib import Path
from typing import List, Tuple

import pdfplumber
import fitz  # PyMuPDF
from docx import Document as DocxDocument
from docx.opc.constants import RELATIONSHIP_TYPE as RT

# Minimum image dimensions to bother captioning (filters out icons/logos)
MIN_IMAGE_WIDTH = 100
MIN_IMAGE_HEIGHT = 100


# ─── Table helpers ────────────────────────────────────────────────────────────

def _table_to_markdown(table: list) -> str:
    """Convert a pdfplumber table (list of rows) to Markdown."""
    if not table or not table[0]:
        return ""
    rows = []
    header = [str(cell or "").strip() for cell in table[0]]
    rows.append("| " + " | ".join(header) + " |")
    rows.append("| " + " | ".join(["---"] * len(header)) + " |")
    for row in table[1:]:
        cells = [str(cell or "").strip() for cell in row]
        rows.append("| " + " | ".join(cells) + " |")
    return "\n".join(rows)


# ─── Image captioning ─────────────────────────────────────────────────────────

def _caption(image_bytes: bytes, mime_type: str, image_index: int) -> str:
    """
    Call Gemini vision to caption an image.
    Returns '[IMAGE {n}: {caption}]' or empty string on failure.
    """
    try:
        from app.services.llm import caption_image
        caption = caption_image(image_bytes, mime_type)
        if caption:
            return f"[IMAGE {image_index}: {caption}]"
    except Exception:
        pass
    return ""


# ─── PDF extraction ───────────────────────────────────────────────────────────

def extract_text_from_pdf(file_bytes: bytes) -> Tuple[str, int]:
    """
    Extract full text from a PDF.
    - Text + tables via pdfplumber (tables → Markdown inline)
    - Images via PyMuPDF → Gemini vision captions injected inline
    Returns (full_text, page_count).
    """
    full_pages = []
    page_count = 0
    image_counter = 0

    # Open with PyMuPDF for image extraction
    mupdf_doc = fitz.open(stream=file_bytes, filetype="pdf")

    with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
        page_count = len(pdf.pages)

        for page_num, page in enumerate(pdf.pages, start=1):
            # ── Text ──────────────────────────────────────────────────────────
            tables = page.extract_tables()
            page_text = page.extract_text(x_tolerance=3, y_tolerance=3) or ""

            page_content = f"\n\n[PAGE {page_num}]\n{page_text}"

            # Inline Markdown tables
            for table in tables:
                md = _table_to_markdown(table)
                if md:
                    page_content += f"\n\n{md}\n"

            # ── Images ────────────────────────────────────────────────────────
            mupdf_page = mupdf_doc[page_num - 1]
            image_list = mupdf_page.get_images(full=True)

            for img_info in image_list:
                xref = img_info[0]
                try:
                    base_image = mupdf_doc.extract_image(xref)
                    width = base_image.get("width", 0)
                    height = base_image.get("height", 0)

                    # Skip tiny images (icons, bullets, watermarks)
                    if width < MIN_IMAGE_WIDTH or height < MIN_IMAGE_HEIGHT:
                        continue

                    image_bytes = base_image["image"]
                    ext = base_image.get("ext", "png")
                    mime = f"image/{ext}" if ext in ("png", "jpeg", "jpg", "webp") else "image/png"
                    if mime == "image/jpg":
                        mime = "image/jpeg"

                    image_counter += 1
                    caption_text = _caption(image_bytes, mime, image_counter)
                    if caption_text:
                        page_content += f"\n\n{caption_text}\n"

                except Exception:
                    # Individual image failure should never crash the pipeline
                    continue

            full_pages.append(page_content)

    mupdf_doc.close()
    return "\n".join(full_pages), page_count


# ─── DOCX extraction ──────────────────────────────────────────────────────────

def extract_text_from_docx(file_bytes: bytes) -> Tuple[str, int]:
    """
    Extract full text from a DOCX file.
    - Paragraphs and tables as text
    - Embedded images → Gemini vision captions injected at end
    Returns (full_text, estimated_page_count).
    """
    doc = DocxDocument(io.BytesIO(file_bytes))
    sections = []
    image_counter = 0

    # Paragraphs
    for para in doc.paragraphs:
        if para.text.strip():
            sections.append(para.text.strip())

    # Tables → Markdown
    for table in doc.tables:
        rows = []
        for i, row in enumerate(table.rows):
            cells = [cell.text.strip() for cell in row.cells]
            rows.append("| " + " | ".join(cells) + " |")
            if i == 0:
                rows.append("| " + " | ".join(["---"] * len(cells)) + " |")
        if rows:
            sections.append("\n".join(rows))

    # Embedded images via relationship parts
    try:
        for rel in doc.part.rels.values():
            if "image" in rel.reltype:
                try:
                    image_bytes = rel.target_part.blob
                    # Detect mime from content type
                    content_type = getattr(rel.target_part, "content_type", "image/png")
                    mime = content_type if content_type.startswith("image/") else "image/png"

                    # Size check — load into PIL or use length heuristic
                    # Use fitz to decode and check dimensions
                    try:
                        pix = fitz.Pixmap(image_bytes)
                        width, height = pix.width, pix.height
                        pix = None  # free memory
                    except Exception:
                        # If we can't decode, skip
                        continue

                    if width < MIN_IMAGE_WIDTH or height < MIN_IMAGE_HEIGHT:
                        continue

                    image_counter += 1
                    caption_text = _caption(image_bytes, mime, image_counter)
                    if caption_text:
                        sections.append(caption_text)

                except Exception:
                    continue
    except Exception:
        pass

    full_text = "\n\n".join(sections)
    word_count = len(full_text.split())
    estimated_pages = max(1, word_count // 300)
    return full_text, estimated_pages


# ─── Router ───────────────────────────────────────────────────────────────────

def extract_text(file_bytes: bytes, filename: str) -> Tuple[str, int]:
    """
    Route to the correct parser based on file extension.
    Returns (full_text, page_count).
    Text may be empty for fully-scanned PDFs with no selectable text —
    in that case image captions (if any) will still be present.
    """
    ext = Path(filename).suffix.lower()
    if ext == ".pdf":
        return extract_text_from_pdf(file_bytes)
    elif ext in (".doc", ".docx"):
        return extract_text_from_docx(file_bytes)
    else:
        raise ValueError(f"Unsupported file type: {ext}. Only PDF and DOCX are supported.")


def save_file(file_bytes: bytes, filename: str, upload_dir: str) -> str:
    """Persist uploaded file to disk and return the saved path."""
    os.makedirs(upload_dir, exist_ok=True)
    safe_name = "".join(c if c.isalnum() or c in "._-" else "_" for c in filename)
    import time
    unique_name = f"{int(time.time())}_{safe_name}"
    path = os.path.join(upload_dir, unique_name)
    with open(path, "wb") as f:
        f.write(file_bytes)
    return path

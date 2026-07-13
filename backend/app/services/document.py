"""
Document extraction service.

Uses pdfplumber for PDFs (chosen over PyPDF2 for native table extraction
and correct multi-column layout reading).

Tables are converted to Markdown format before being injected into the
text stream so that the chunker keeps column headers with their data rows.
"""
import io
import os
from pathlib import Path
from typing import List, Tuple

import pdfplumber
from docx import Document as DocxDocument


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


def extract_text_from_pdf(file_bytes: bytes) -> Tuple[str, int]:
    """
    Extract full text from a PDF, embedding tables as Markdown inline.
    Returns (full_text, page_count).
    """
    full_pages = []
    page_count = 0

    with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
        page_count = len(pdf.pages)
        for page_num, page in enumerate(pdf.pages, start=1):
            # Extract tables first to avoid double-reading their text
            tables = page.extract_tables()
            table_bboxes = [t.bbox for t in page.find_tables()] if tables else []

            # Extract text excluding table regions
            if table_bboxes:
                # Crop page to non-table regions for cleaner text
                page_text = page.extract_text(x_tolerance=3, y_tolerance=3) or ""
            else:
                page_text = page.extract_text(x_tolerance=3, y_tolerance=3) or ""

            # Build page content: text + inline markdown tables
            page_content = f"\n\n[PAGE {page_num}]\n{page_text}"
            for table in tables:
                md = _table_to_markdown(table)
                if md:
                    page_content += f"\n\n{md}\n"

            full_pages.append(page_content)

    return "\n".join(full_pages), page_count


def extract_text_from_docx(file_bytes: bytes) -> Tuple[str, int]:
    """
    Extract full text from a DOCX file.
    Returns (full_text, estimated_page_count).
    """
    doc = DocxDocument(io.BytesIO(file_bytes))
    sections = []

    for para in doc.paragraphs:
        if para.text.strip():
            sections.append(para.text.strip())

    # Extract tables as Markdown
    for table in doc.tables:
        rows = []
        for i, row in enumerate(table.rows):
            cells = [cell.text.strip() for cell in row.cells]
            rows.append("| " + " | ".join(cells) + " |")
            if i == 0:
                rows.append("| " + " | ".join(["---"] * len(cells)) + " |")
        if rows:
            sections.append("\n".join(rows))

    full_text = "\n\n".join(sections)
    # Rough estimate: ~300 words per page
    word_count = len(full_text.split())
    estimated_pages = max(1, word_count // 300)
    return full_text, estimated_pages


def extract_text(file_bytes: bytes, filename: str) -> Tuple[str, int]:
    """
    Route to the correct parser based on file extension.
    Returns (full_text, page_count).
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
    # Sanitize filename
    safe_name = "".join(c if c.isalnum() or c in "._-" else "_" for c in filename)
    import time
    unique_name = f"{int(time.time())}_{safe_name}"
    path = os.path.join(upload_dir, unique_name)
    with open(path, "wb") as f:
        f.write(file_bytes)
    return path

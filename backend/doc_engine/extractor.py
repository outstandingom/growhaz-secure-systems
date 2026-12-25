"""Server-side text extraction and critical-field parsing for PDF, images (OCR), DOCX, CSV, and text files."""

from __future__ import annotations

import base64
import csv
import io
import os
import re
from typing import Any


IMAGE_EXTS = {
    "jpg", "jpeg", "png", "webp", "bmp", "tiff", "tif", "gif", "jfif",
}

TEXT_EXTS = {
    "txt", "md", "json", "xml", "html", "htm", "rtf", "log",
    "ini", "cfg", "yaml", "yml", "toml", "sql", "js", "ts", "py",
    "java", "c", "cpp", "h", "css", "scss", "sh", "ps1", "rb", "php", "go", "rs",
}

LABELLED_FIELD_PATTERNS: list[tuple[str, str]] = [
    ("name", r"(?:student\s*name|recipient\s*name|candidate\s*name|full\s*name|name)\s*[:\-]\s*([^\n\r,;]{2,80})"),
    ("id_number", r"(?:roll\s*no\.?|reg(?:istration)?\s*no\.?|enrollment\s*no\.?|certificate\s*id|doc(?:ument)?\s*id|id\s*no\.?|tracking\s*id)\s*[:\-]\s*([A-Za-z0-9\-_/]{3,40})"),
    ("institution", r"(?:institution|university|college|institute|issued\s*by|organization)\s*[:\-]\s*([^\n\r,;]{2,100})"),
    ("degree", r"(?:degree|course|program|qualification|title)\s*[:\-]\s*([^\n\r,;]{2,80})"),
    ("date", r"(?:issue\s*date|issued\s*on|date\s*of\s*issue|date)\s*[:\-]\s*([^\n\r,;]{4,40})"),
    ("amount", r"(?:total\s*amount|amount|grand\s*total|net\s*payable|fees?)\s*[:\-]\s*([^\n\r,;]{1,40})"),
]

EMAIL_RE = re.compile(r"\b[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}\b")
DATE_RE = re.compile(
    r"\b(?:\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[-/]\d{1,2}[-/]\d{2,4}|"
    r"(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2},?\s+\d{2,4})\b",
    re.IGNORECASE,
)
CODE_ID_RE = re.compile(r"\b(?=[A-Za-z0-9\-_/]*\d)[A-Za-z0-9][A-Za-z0-9\-_/]{3,}\b")
NUMBER_RE = re.compile(r"\b\d+(?:[.,]\d+)?\b")


def _get_ext(file_name: str, mime_type: str = "") -> str:
    _, ext = os.path.splitext(file_name or "")
    ext = ext.lstrip(".").lower()
    if ext:
        return ext
    mime = (mime_type or "").lower()
    if "pdf" in mime:
        return "pdf"
    if "csv" in mime:
        return "csv"
    if "wordprocessingml" in mime or "docx" in mime:
        return "docx"
    if mime.startswith("image/"):
        return mime.split("/", 1)[1].split(";")[0].strip()
    if mime.startswith("text/"):
        return "txt"
    return ""


def _decode_text_bytes(file_bytes: bytes) -> str:
    for enc in ("utf-8-sig", "utf-8", "utf-16", "latin-1"):
        try:
            return file_bytes.decode(enc)
        except UnicodeDecodeError:
            continue
    return file_bytes.decode("utf-8", errors="replace")


def _ocr_via_self_hosted(
    file_bytes: bytes,
    file_name: str,
    mime_type: str,
    warnings: list[str],
) -> tuple[str, str] | None:
    """
    Send an image (or rendered PDF page) to the user's self-hosted OCR endpoint.
    Supports both multipart/form-data OCR servers and OpenAI-compatible vision /chat/completions.
    Returns (extracted_text, model_label) on success, or None to fall back to pytesseract.
    """
    url = (os.getenv("SELF_HOSTED_OCR_URL") or "").strip()
    if not url:
        return None

    import requests

    api_key = (os.getenv("SELF_HOSTED_OCR_API_KEY") or "").strip()
    model_name = (os.getenv("SELF_HOSTED_OCR_MODEL") or "ocr-1").strip()
    fmt = (os.getenv("SELF_HOSTED_OCR_FORMAT") or "auto").strip().lower()
    use_openai = fmt == "openai" or (fmt == "auto" and url.rstrip("/").endswith("/chat/completions"))

    headers: dict[str, str] = {}
    if api_key:
        headers["Authorization"] = f"Bearer {api_key}"

    try:
        if use_openai:
            mime = mime_type or "image/png"
            b64 = base64.b64encode(file_bytes).decode("ascii")
            payload = {
                "model": model_name,
                "temperature": 0,
                "messages": [
                    {
                        "role": "user",
                        "content": [
                            {
                                "type": "text",
                                "text": "Extract ALL readable text verbatim from this document image. Return only the extracted text with original word order.",
                            },
                            {
                                "type": "image_url",
                                "image_url": {"url": f"data:{mime};base64,{b64}"},
                            },
                        ],
                    }
                ],
            }
            resp = requests.post(url, headers={**headers, "Content-Type": "application/json"}, json=payload, timeout=90)
            resp.raise_for_status()
            data = resp.json()
            text = (
                ((data.get("choices") or [{}])[0].get("message") or {}).get("content")
                or data.get("text")
                or ""
            )
            if isinstance(text, list):
                text = " ".join(str(part.get("text") or "") for part in text if isinstance(part, dict))
            text = str(text).strip()
            if text:
                return text, f"self-hosted:{model_name}"
        else:
            resp = requests.post(
                url,
                headers=headers,
                files={"file": (file_name or "document.png", file_bytes, mime_type or "application/octet-stream")},
                data={"model": model_name},
                timeout=90,
            )
            resp.raise_for_status()
            ctype = (resp.headers.get("content-type") or "").lower()
            if "application/json" in ctype:
                data = resp.json()
                text = (
                    data.get("text")
                    or data.get("markdown")
                    or data.get("content")
                    or data.get("result")
                    or ((data.get("data") or {}).get("text") if isinstance(data.get("data"), dict) else "")
                    or ""
                )
                text = str(text).strip()
            else:
                text = resp.text.strip()
            if text:
                return text, f"self-hosted:{model_name}"
    except Exception as exc:
        warnings.append(f"Self-hosted OCR fallback to pytesseract: {exc}")
        return None

    return None


def _ocr_pil_image(img: Any, warnings: list[str]) -> str:
    try:
        import pytesseract
        from PIL import ImageOps, ImageFilter
    except ImportError as exc:
        raise RuntimeError(f"OCR dependencies missing: {exc}") from exc

    gray = ImageOps.grayscale(img)
    enhanced = ImageOps.autocontrast(gray).filter(ImageFilter.SHARPEN)
    for lang in ("eng+hin", "eng"):
        try:
            text = pytesseract.image_to_string(enhanced, lang=lang)
            if text and text.strip():
                return text
        except Exception as exc:
            warnings.append(f"OCR lang={lang} fallback: {exc}")
    return pytesseract.image_to_string(enhanced)


def _extract_pdf(file_bytes: bytes, warnings: list[str]) -> tuple[str, str, bool]:
    try:
        from pypdf import PdfReader
    except ImportError as exc:
        raise RuntimeError(f"pypdf is required for PDF extraction: {exc}") from exc

    reader = PdfReader(io.BytesIO(file_bytes))
    pages_text: list[str] = []
    for page in reader.pages:
        pages_text.append(page.extract_text() or "")
    digital_text = "\n".join(pages_text).strip()

    if len(re.sub(r"\s+", "", digital_text)) >= 20:
        return digital_text, "pypdf", False

    # Fallback to OCR for scanned / image-only PDFs
    try:
        from pdf2image import convert_from_bytes
    except ImportError as exc:
        warnings.append(f"pdf2image unavailable for scanned PDF fallback: {exc}")
        return digital_text, "pypdf", False

    images = convert_from_bytes(file_bytes, dpi=250)
    ocr_pages: list[str] = []
    used_self_hosted = ""
    for idx, im in enumerate(images):
        buf = io.BytesIO()
        im.save(buf, format="PNG")
        sh = _ocr_via_self_hosted(buf.getvalue(), f"page_{idx + 1}.png", "image/png", warnings)
        if sh:
            ocr_pages.append(sh[0])
            used_self_hosted = sh[1]
        else:
            ocr_pages.append(_ocr_pil_image(im, warnings))
    ocr_text = "\n".join(ocr_pages).strip()
    if ocr_text:
        return ocr_text, used_self_hosted or "pdf2image+pytesseract", True
    return digital_text, "pypdf", False


def _extract_image(file_bytes: bytes, file_name: str, mime_type: str, warnings: list[str]) -> tuple[str, str, bool]:
    sh = _ocr_via_self_hosted(file_bytes, file_name, mime_type or "image/png", warnings)
    if sh:
        return sh[0], sh[1], True

    try:
        from PIL import Image
    except ImportError as exc:
        raise RuntimeError(f"Pillow is required for image extraction: {exc}") from exc

    with Image.open(io.BytesIO(file_bytes)) as img:
        text = _ocr_pil_image(img, warnings)
    return text.strip(), "pytesseract", True


def _extract_docx(file_bytes: bytes) -> tuple[str, str, bool]:
    try:
        from docx import Document
    except ImportError as exc:
        raise RuntimeError(f"python-docx is required for DOCX extraction: {exc}") from exc

    doc = Document(io.BytesIO(file_bytes))
    parts: list[str] = []
    for p in doc.paragraphs:
        if p.text and p.text.strip():
            parts.append(p.text.strip())
    for table in doc.tables:
        for row in table.rows:
            cells = [c.text.strip() for c in row.cells if c.text and c.text.strip()]
            if cells:
                parts.append(" ".join(cells))
    return "\n".join(parts).strip(), "python-docx", False


def _extract_csv(file_bytes: bytes) -> tuple[str, str, bool]:
    raw = _decode_text_bytes(file_bytes)
    reader = csv.reader(io.StringIO(raw))
    rows: list[str] = []
    for row in reader:
        cleaned_cells = [cell.strip() for cell in row if cell and cell.strip()]
        if cleaned_cells:
            rows.append(" ".join(cleaned_cells))
    return "\n".join(rows).strip(), "csv-canonical", False


def extract_text(file_bytes: bytes, file_name: str, mime_type: str = "") -> dict[str, Any]:
    """Extract raw text deterministically from PDF, image, DOCX, CSV, or plain text."""
    ext = _get_ext(file_name, mime_type)
    warnings: list[str] = []

    if ext == "pdf":
        raw_text, method, ocr_used = _extract_pdf(file_bytes, warnings)
    elif ext in IMAGE_EXTS:
        raw_text, method, ocr_used = _extract_image(file_bytes, file_name, mime_type, warnings)
    elif ext == "docx":
        raw_text, method, ocr_used = _extract_docx(file_bytes)
    elif ext == "csv":
        raw_text, method, ocr_used = _extract_csv(file_bytes)
    elif ext in TEXT_EXTS or (mime_type or "").startswith("text/"):
        raw_text, method, ocr_used = _decode_text_bytes(file_bytes).strip(), "text-decode", False
    else:
        # Best-effort text decode for unknown text-like formats
        raw_text, method, ocr_used = _decode_text_bytes(file_bytes).strip(), "text-fallback", False
        warnings.append(f"Unsupported extension '.{ext}', used UTF-8 fallback")

    return {
        "raw_text": raw_text,
        "method": method,
        "file_ext": ext,
        "ocr_used": ocr_used,
        "warnings": warnings,
    }


def detect_document_type(text: str) -> str:
    """Classify document type using deterministic keyword rules."""
    t = (text or "").lower()
    if any(k in t for k in ("transaction", "utr", "debited", "bank statement")):
        return "financial_document"
    if any(k in t for k in ("aadhaar", "government of india", "passport", "आधार")):
        return "identity_document"
    if any(k in t for k in ("invoice", "gst", "चालान", "bill to")):
        return "invoice"
    if any(k in t for k in ("degree", "diploma", "university", "certificate", "studying", "studing", "विश्वविद्यालय")):
        return "certificate"
    if any(k in t for k in ("registry", "रजिस्ट्री", "पंजीकरण")):
        return "land_registry"
    return "document"


def extract_critical_fields(text: str) -> dict[str, Any]:
    """Extract high-signal fields (IDs, dates, numbers, emails, labelled values) for tamper detection."""
    src = text or ""
    named_fields: dict[str, str] = {}
    for key, pattern in LABELLED_FIELD_PATTERNS:
        match = re.search(pattern, src, re.IGNORECASE)
        if match:
            val = re.sub(r"\s+", " ", match.group(1)).strip(" .:-")
            if val:
                named_fields[key] = val.lower()

    emails = sorted({m.lower() for m in EMAIL_RE.findall(src)})
    dates = sorted({re.sub(r"\s+", " ", m.lower()).strip() for m in DATE_RE.findall(src)})
    codes = sorted({m.lower() for m in CODE_ID_RE.findall(src)})
    numbers = sorted({m.replace(",", "") for m in NUMBER_RE.findall(src)})

    return {
        "named_fields": named_fields,
        "emails": emails,
        "dates": dates,
        "codes": codes,
        "numbers": numbers,
    }

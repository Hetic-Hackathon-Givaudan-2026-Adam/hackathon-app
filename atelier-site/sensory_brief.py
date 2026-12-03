"""Read an optional brief locally; never store the upload or send it to a model."""
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile, BadZipFile
import xml.etree.ElementTree as ET

MAX_BYTES = 10 * 1024 * 1024


def extract(filename, content):
    if not content or len(content) > MAX_BYTES:
        raise ValueError("Le document doit contenir du texte et faire moins de 10 Mo.")
    suffix = Path(filename).suffix.lower()
    if suffix == '.txt':
        try:
            text = content.decode('utf-8-sig')
        except UnicodeDecodeError:
            text = content.decode('cp1252')
    elif suffix == '.docx':
        try:
            with ZipFile(BytesIO(content)) as archive:
                info = archive.getinfo('word/document.xml')
                if info.file_size > MAX_BYTES:
                    raise ValueError("Ce document Word est trop volumineux une fois décompressé.")
                xml = archive.read(info)
            root = ET.fromstring(xml)
            ns = {'w': 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
            text = '\n'.join(''.join(p.itertext()) for p in root.findall('.//w:p', ns))
        except (BadZipFile, KeyError, ET.ParseError) as error:
            raise ValueError("Ce fichier Word ne peut pas être lu.") from error
    elif suffix == '.pdf':
        try:
            from pypdf import PdfReader
        except ImportError as error:
            raise ValueError("La lecture PDF n’est pas installée sur ce serveur. Utilisez TXT ou DOCX.") from error
        try:
            reader = PdfReader(BytesIO(content))
            if len(reader.pages) > 50:
                raise ValueError("Limitez votre PDF à 50 pages.")
            text = '\n'.join(page.extract_text() or '' for page in reader.pages)
        except ValueError:
            raise
        except Exception as error:
            raise ValueError("Ce PDF ne peut pas être lu ou est protégé.") from error
    else:
        raise ValueError("Choisissez un fichier TXT, PDF ou DOCX.")
    text = text.strip()
    if not text:
        raise ValueError("Aucun texte extrait. Pour un document scanné, collez son texte manuellement.")
    if len(text) > 12000:
        raise ValueError("Ce brief contient plus de 12 000 caractères. Importez une version plus courte.")
    return text

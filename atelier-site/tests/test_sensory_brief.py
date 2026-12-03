import io
import unittest
import zipfile
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from sensory_brief import extract

class BriefTests(unittest.TestCase):
    def test_text_and_word(self):
        self.assertEqual(extract('brief.txt', 'Un parfum boisé'.encode()), 'Un parfum boisé')
        buf=io.BytesIO()
        with zipfile.ZipFile(buf, 'w') as archive:
            archive.writestr('word/document.xml', '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Vanille</w:t></w:r></w:p></w:body></w:document>')
        self.assertEqual(extract('brief.docx',buf.getvalue()),'Vanille')
    def test_reject_unsupported_empty_and_overlong(self):
        for name,data in [('brief.exe',b'hello'),('brief.txt',b' '),('brief.txt',b'x'*12001),('brief.docx',b'broken')]:
            with self.assertRaises(ValueError):extract(name,data)

if __name__=='__main__':unittest.main()

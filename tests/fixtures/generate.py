from pathlib import Path
from xml.sax.saxutils import escape
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).parent
lines = [
    'Jordan Example - Frontend Developer',
    'jordan@example.com | +1 415 555 0123',
    'SUMMARY',
    'Developer with 5 years of experience building useful digital products.',
    'EXPERIENCE',
    'Built React and TypeScript interfaces with JavaScript, HTML, and CSS.',
    'Delivered responsive design, integrated REST APIs, and collaborated in Agile teams.',
    'Used Git and Figma to collaborate. Improved conversion by 25 percent.',
    'PROJECTS',
    'Created a React component library. Wrote basic Jest tests and semantic HTML.',
    'SKILLS',
    'React, TypeScript, JavaScript, HTML, CSS, Git, Figma, REST APIs, responsive design.',
    'EDUCATION',
    'Bachelor of Science in Computer Science - Example University.',
]

content = 'BT /F1 12 Tf 50 780 Td 18 TL\n'
for line in lines:
    encoded = line.replace('\\', '\\\\').replace('(', '\\(').replace(')', '\\)')
    content += f'({encoded}) Tj T*\n'
content += 'ET'
objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    f'<< /Length {len(content.encode())} >>\nstream\n{content}\nendstream',
]
result = b'%PDF-1.4\n'
offsets = [0]
for index, obj in enumerate(objects, 1):
    offsets.append(len(result))
    result += f'{index} 0 obj\n{obj}\nendobj\n'.encode()
xref = len(result)
result += f'xref\n0 {len(objects)+1}\n0000000000 65535 f \n'.encode()
for offset in offsets[1:]:
    result += f'{offset:010d} 00000 n \n'.encode()
result += f'trailer\n<< /Size {len(objects)+1} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n'.encode()
(root / 'resume.pdf').write_bytes(result)

xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'
xml += ''.join(f'<w:p><w:r><w:t>{escape(line)}</w:t></w:r></w:p>' for line in lines)
xml += '</w:body></w:document>'
with ZipFile(root / 'resume.docx', 'w', ZIP_DEFLATED) as archive:
    archive.writestr('[Content_Types].xml', '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>')
    archive.writestr('_rels/.rels', '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>')
    archive.writestr('word/document.xml', xml)
print('Generated minimal PDF and DOCX browser-test fixtures.')

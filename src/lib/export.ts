function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportTXT(text: string, filename = 'document.txt') {
  downloadBlob(new Blob([text], { type: 'text/plain;charset=utf-8' }), filename);
}

export function exportDOC(text: string, filename = 'document.doc') {
  const escaped = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const html = `<html xmlns:o='urn:schemas-microsoft-com:office:office'
    xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
    <head><meta charset='utf-8'></head>
    <body><pre style="font-family:Times New Roman;font-size:12pt;white-space:pre-wrap">${escaped}</pre></body></html>`;
  downloadBlob(new Blob([html], { type: 'application/msword' }), filename);
}

export function exportPrint(text: string) {
  const escaped = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const html = `<!DOCTYPE html><html><head><title>GRmagazin Office — Print</title>
    <style>body{font-family:Georgia,serif;font-size:12pt;line-height:1.8;max-width:680px;margin:40px auto;color:#111}
    pre{white-space:pre-wrap;word-break:break-word;font-family:inherit}</style></head>
    <body><pre>${escaped}</pre></body></html>`;

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!doc) { iframe.remove(); return; }
  doc.open();
  doc.write(html);
  doc.close();
  setTimeout(() => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      setTimeout(() => iframe.remove(), 1000);
    }
  }, 200);
}

// ── File import ───────────────────────────────────────────────────────────────

function stripRtf(rtf: string): string {
  return rtf
    .replace(/\\par\b\s?/g, '\n')
    .replace(/\\line\b\s?/g, '\n')
    .replace(/\\tab\b\s?/g, '\t')
    // Unicode escapes: \uN?
    .replace(/\\u-?\d+\?/g, '')
    // Hex char escapes: \'xx
    .replace(/\\'([0-9a-fA-F]{2})/g, (_, h) => {
      try { return String.fromCharCode(parseInt(h, 16)); } catch { return ''; }
    })
    // Control words
    .replace(/\\[a-zA-Z]+-?\d*\s?/g, '')
    // Control symbols
    .replace(/\\[^a-zA-Z\s]/g, '')
    // Braces
    .replace(/[{}]/g, '')
    // Clean whitespace
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function importFile(file: File): Promise<string> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Σφάλμα ανάγνωσης αρχείου'));

    if (ext === 'txt') {
      reader.onload = e => resolve((e.target?.result as string) ?? '');
      reader.readAsText(file, 'UTF-8');

    } else if (ext === 'rtf') {
      reader.onload = e => resolve(stripRtf((e.target?.result as string) ?? ''));
      reader.readAsText(file, 'UTF-8');

    } else if (ext === 'docx') {
      // DOCX is a ZIP; try to extract <w:t> XML nodes (works only if stored uncompressed)
      reader.onload = e => {
        const raw = (e.target?.result as string) ?? '';
        const matches = raw.match(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>/g) ?? [];
        const content = matches
          .map(m => m.replace(/<[^>]+>/g, ''))
          .join(' ')
          .replace(/\s+/g, ' ')
          .trim();
        if (content.length > 10) {
          resolve(content);
        } else {
          reject(new Error(
            'Το .docx δεν μπόρεσε να αποκωδικοποιηθεί αυτόματα.\n' +
            'Ανοίξτε το στο Word → Αποθήκευση ως → .txt και ξαναφορτώστε.'
          ));
        }
      };
      reader.readAsText(file, 'latin1');

    } else if (ext === 'doc') {
      reject(new Error(
        'Τα αρχεία .doc (Word 97-2003) δεν υποστηρίζονται.\n' +
        'Χρησιμοποιήστε .docx, .txt ή .rtf'
      ));

    } else {
      reject(new Error(`Μη υποστηριζόμενη μορφή αρχείου: .${ext}`));
    }
  });
}

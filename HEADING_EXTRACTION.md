# Heading Extraction - Implementation Guide

## Current Implementation

### DOCX Files
Uses **mammoth** library with custom style mapping to convert DOCX to HTML, then extracts headings from the HTML structure. This approach:
- ✅ Preserves heading levels (h1-h6)
- ✅ Works with standard Word heading styles
- ✅ Has fallback for bold text patterns

### PDF Files
Uses **pdf-parse** with improved heuristics to detect headings:
- ✅ Detects numbered headings (1., 1.1, 1.1.1, etc.)
- ✅ Detects ALL CAPS headings
- ✅ Detects common patterns (Chapter, Part, Section, Appendix)
- ✅ Uses context clues (short lines followed by paragraphs)
- ✅ Removes duplicates

## Library Recommendations

### For DOCX (Current: ✅ Good)

**Best Option: mammoth**
- Already implemented
- Converts DOCX to HTML preserving structure
- Works well with standard Word heading styles
- Lightweight and reliable

**Alternative Options:**
1. **docx** - Can read DOCX files but is primarily for creating documents
2. **officegen** - Older library, less maintained
3. **docxtemplater** - Good for templates, not ideal for parsing

### For PDF (Current: ✅ Improved heuristics)

**Current: pdf-parse**
- Simple and reliable
- Good for text extraction
- Limited structure information

**Better Options (if needed):**

1. **pdfjs-dist** (Mozilla PDF.js)
   ```bash
   npm install pdfjs-dist
   ```
   - Can extract structured content from tagged PDFs
   - More complex but better structure detection
   - Requires additional setup

2. **pdf2json**
   ```bash
   npm install pdf2json
   ```
   - Better layout analysis
   - Can detect font sizes and positions
   - Good for heading detection based on formatting

3. **pdf-lib**
   ```bash
   npm install pdf-lib
   ```
   - Good for manipulation
   - Less ideal for extraction

## Improvements Made

### DOCX Extraction
- Added custom style mapping for heading detection
- Fallback to bold text patterns if no headings found
- Better error handling

### PDF Extraction
- Multiple heuristics:
  1. Numbered patterns (1., 1.1, etc.)
  2. Common prefixes (Chapter, Part, Section)
  3. ALL CAPS detection
  4. Context-based detection (short lines + paragraphs)
  5. Title case detection
- Duplicate removal
- Better level detection (h1-h6 based on numbering depth)

## Testing

To test heading extraction:

1. **For DOCX:**
   - Create a Word document with proper heading styles (Heading 1, Heading 2, etc.)
   - Upload and check if headings are detected correctly

2. **For PDF:**
   - Use a PDF with numbered sections
   - Or PDF with clear heading patterns
   - Check if headings are detected

## Future Improvements

### For Better PDF Heading Detection:
1. Install `pdfjs-dist` for tagged PDF support
2. Use font size analysis to detect headings
3. Implement OCR for scanned PDFs (using Tesseract.js)

### For Better DOCX Heading Detection:
1. Parse DOCX XML directly for custom styles
2. Use `jszip` + `xml2js` to read styles.xml
3. Map custom heading styles to levels

## Troubleshooting

**No headings detected:**
- Check if document uses standard heading styles
- For PDFs, headings might not have clear patterns
- Try documents with numbered sections

**Wrong heading levels:**
- DOCX: Ensure Word heading styles are used (Heading 1-6)
- PDF: Levels are inferred from patterns; may need adjustment

**Too many false positives:**
- PDF heuristics might pick up non-heading text
- Adjust thresholds in `extractPdfHeadings()` function

## Dependencies Installed

- ✅ mammoth - DOCX to HTML conversion
- ✅ pdf-parse - PDF text extraction
- ✅ cheerio - HTML parsing for headings
- 📦 jszip - For direct DOCX XML parsing (optional, not currently used)
- 📦 xml2js - For XML parsing (optional, not currently used)

To remove unused dependencies:
```bash
npm uninstall jszip xml2js
```


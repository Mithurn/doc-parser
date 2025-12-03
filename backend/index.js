import express from 'express';
import multer from 'multer';
import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';
import * as cheerio from 'cheerio';
import cors from 'cors';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
// pdfjs-dist will be loaded dynamically if needed

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 4000;

// Middleware
app.use(cors());
app.use(express.json());

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, 'uploads');
fs.mkdir(uploadsDir, { recursive: true }).catch(console.error);

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['.pdf', '.docx'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedTypes.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF and DOCX files are allowed'));
    }
  }
});

// Helper function to extract headings from HTML
function extractHeadings(html) {
  const $ = cheerio.load(html);
  const headings = [];
  
  // Extract h1-h6 headings
  $('h1, h2, h3, h4, h5, h6').each((i, elem) => {
    const text = $(elem).text().trim();
    if (text) {
      headings.push({
        level: elem.tagName.toLowerCase(),
        text: text
      });
    }
  });
  
  return headings;
}

// Improved function to extract headings from DOCX using mammoth with better configuration
async function extractDocxHeadings(docxBuffer) {
  try {
    // Use mammoth with custom style mapping to preserve heading levels
    const result = await mammoth.convertToHtml({ 
      buffer: docxBuffer,
      styleMap: [
        "p[style-name='Heading 1'] => h1:fresh",
        "p[style-name='Heading 2'] => h2:fresh",
        "p[style-name='Heading 3'] => h3:fresh",
        "p[style-name='Heading 4'] => h4:fresh",
        "p[style-name='Heading 5'] => h5:fresh",
        "p[style-name='Heading 6'] => h6:fresh",
        "p[style-name='heading 1'] => h1:fresh",
        "p[style-name='heading 2'] => h2:fresh",
        "p[style-name='heading 3'] => h3:fresh",
        "p[style-name='heading 4'] => h4:fresh",
        "p[style-name='heading 5'] => h5:fresh",
        "p[style-name='heading 6'] => h6:fresh",
        "p[style-name='Title'] => h1:fresh",
        "p[style-name='Subtitle'] => h2:fresh"
      ]
    });
    
    const headings = extractHeadings(result.value);
    
    // If no headings found, also check for bold/large text patterns
    if (headings.length === 0) {
      const $ = cheerio.load(result.value);
      
      // Look for strong/bold paragraphs that might be headings
      $('p strong').each((i, elem) => {
        const text = $(elem).text().trim();
        const parent = $(elem).parent();
        const fullText = parent.text().trim();
        
        // If the paragraph is mostly bold and short, it might be a heading
        if (text.length < 100 && fullText.length < 150 && text.length > 3) {
          headings.push({
            level: 'h2',
            text: fullText
          });
        }
      });
    }
    
    return headings;
  } catch (error) {
    console.error('Error parsing DOCX:', error);
    return [];
  }
}

// Helper function to check if text looks like a heading (not a false positive)
function isValidHeading(text) {
  const trimmed = text.trim();
  
  // Filter out obvious false positives
  const falsePositivePatterns = [
    // Mathematical expressions
    /^[,=\[\](){}]/,  // Starts with math symbols
    /[=<>≤≥≈±∞∑∏∫]/g,  // Contains math operators
    /^for\s+[a-z]\s*=\s*\d+/i,  // "for n = 1"
    /^[a-z]\s*=\s*\d+/i,  // "n = 1"
    /\d+\s*[,\s]+\d+\s*[,\s]+\d+/,  // Multiple numbers
    
    // Figure/Table captions
    /^(fig|figure|table|eq|equation)\s*[\.:]\s*\d+/i,
    /^fig\.\s*\d+/i,
    /^table\s*\d+/i,
    
    // Sentence fragments
    /^[•\-\*]\s*/,  // Starts with bullet
    /^[a-z]/,  // Starts with lowercase (usually not a heading)
    /^(and|or|but|the|a|an|in|on|at|for|to|of|with|by)\s/i,  // Starts with common words
    
    // Incomplete sentences
    /^,/,  // Starts with comma
    /^so\s+that/i,  // "so that"
    /^[A-Z][a-z]*\s+and\s+therefore/,  // Fragment
    
    // Too short or meaningless
    /^.{1,2}$/,  // 1-2 characters
    /^[A-Z]{1,2}$/,  // Single letters
    
    // Lists or enumerations without context
    /^[•\-\*]\s*[A-Z][a-z]*$/  // Single word after bullet
  ];
  
  for (const pattern of falsePositivePatterns) {
    if (pattern.test(trimmed)) {
      return false;
    }
  }
  
  // Must have at least 3 words or be a meaningful phrase
  const words = trimmed.split(/\s+/).filter(w => w.length > 0);
  if (words.length < 2) {
    return false;
  }
  
  // Check for too many numbers (likely data/equations)
  const numberCount = (trimmed.match(/\d+/g) || []).length;
  if (numberCount > 3) {
    return false;
  }
  
  // Check for excessive punctuation (likely not a heading)
  const punctCount = (trimmed.match(/[.,;:!?]/g) || []).length;
  if (punctCount > 2) {
    return false;
  }
  
  return true;
}

// BEST SOLUTION: Font-size based heading extraction using pdfjs-dist
async function extractPdfHeadingsAdvanced(pdfBuffer) {
  try {
    // Dynamically import pdfjs-dist (only if needed)
    let pdfjsLib;
    try {
      pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs');
    } catch (importError) {
      console.warn('pdfjs-dist import failed, using fallback:', importError.message);
      return null; // Fall back to text-based method
    }
    
    // Load PDF document (pdfjs expects Uint8Array)
    const loadingTask = pdfjsLib.getDocument({
      data: new Uint8Array(pdfBuffer),
      useSystemFonts: true,
      verbosity: 0,
      isEvalSupported: false
    });
    
    const pdfDocument = await loadingTask.promise;
    const numPages = pdfDocument.numPages;
    
    // Collect all text items with font information
    const textItems = [];
    
    for (let pageNum = 1; pageNum <= Math.min(numPages, 50); pageNum++) { // Limit to 50 pages for performance
      const page = await pdfDocument.getPage(pageNum);
      const textContent = await page.getTextContent();
      
      textContent.items.forEach(item => {
        if (item.str && item.str.trim()) {
          // Extract font size - try multiple methods
          let fontSize = 12; // default
          
          if (item.transform && item.transform.length >= 6) {
            // Font size is usually the first element of transform matrix
            fontSize = Math.abs(item.transform[0] || item.transform[3] || 12);
          }
          
          if (item.height && item.height > 0) {
            fontSize = item.height;
          }
          
          // Get Y position for line grouping
          const y = item.transform && item.transform[5] ? item.transform[5] : 0;
          const x = item.transform && item.transform[4] ? item.transform[4] : 0;
          
          textItems.push({
            text: item.str.trim(),
            fontSize: fontSize,
            y: y,
            x: x,
            page: pageNum,
            fontName: item.fontName || '',
            width: item.width || 0
          });
        }
      });
    }
    
    // Group text items into lines based on Y position and page
    // Group items that are on the same horizontal line (same Y, within tolerance)
    const linesMap = new Map();
    const TOLERANCE = 2; // pixels tolerance for same line
    
    textItems.forEach(item => {
      // Round Y position for grouping
      const roundedY = Math.round(item.y / TOLERANCE) * TOLERANCE;
      const lineKey = `${item.page}-${roundedY}`;
      
      if (!linesMap.has(lineKey)) {
        linesMap.set(lineKey, {
          key: lineKey,
          text: item.text,
          fontSize: item.fontSize,
          page: item.page,
          y: item.y,
          items: [item]
        });
      } else {
        const line = linesMap.get(lineKey);
        // Append text (sort by X position to maintain order)
        line.items.push(item);
        line.items.sort((a, b) => a.x - b.x);
        line.text = line.items.map(i => i.text).join(' ');
        // Use the most common or largest font size in the line
        if (item.fontSize > line.fontSize) {
          line.fontSize = item.fontSize;
        }
      }
    });
    
    // Convert map to array and sort by page and Y position (top to bottom)
    const lines = Array.from(linesMap.values()).sort((a, b) => {
      if (a.page !== b.page) return a.page - b.page;
      return b.y - a.y; // Higher Y = higher on page
    });
    
    // Calculate font size statistics
    const fontSizes = lines.map(l => l.fontSize).filter(f => f > 0 && f < 100); // Filter outliers
    if (fontSizes.length === 0) return null;
    
    // Calculate statistics
    fontSizes.sort((a, b) => a - b);
    const medianFontSize = fontSizes[Math.floor(fontSizes.length / 2)];
    const avgFontSize = fontSizes.reduce((a, b) => a + b, 0) / fontSizes.length;
    const bodyFontSize = Math.min(medianFontSize, avgFontSize);
    
    // Cluster font sizes (group similar sizes together)
    const uniqueSizes = [...new Set(fontSizes)].sort((a, b) => b - a); // Largest first
    
    // Identify heading sizes (larger than body text)
    const headingThreshold = bodyFontSize * 1.1; // 10% larger than body
    const headingSizes = uniqueSizes.filter(size => size >= headingThreshold);
    
    // If no clear headings found, return null to use fallback
    if (headingSizes.length === 0) return null;
    
    // Map font sizes to heading levels
    // Largest font = h1, second = h2, etc.
    const sizeToLevel = new Map();
    
    // Cluster sizes that are very close together (within 1pt)
    const clusteredSizes = [];
    headingSizes.forEach(size => {
      const cluster = clusteredSizes.find(c => Math.abs(c.base - size) < 1);
      if (cluster) {
        cluster.sizes.push(size);
      } else {
        clusteredSizes.push({ base: size, sizes: [size] });
      }
    });
    
    // Sort clusters by size (largest first) and assign levels
    clusteredSizes.sort((a, b) => b.base - a.base);
    clusteredSizes.forEach((cluster, index) => {
      const level = Math.min(index + 1, 6); // h1 to h6
      cluster.sizes.forEach(size => {
        sizeToLevel.set(size, level);
      });
    });
    
    // Extract headings
    const headings = [];
    lines.forEach((line, index) => {
      const text = line.text.trim();
      if (!text || text.length < 3) return;
      
      // Check if this line has a heading-level font size
      if (sizeToLevel.has(line.fontSize)) {
        const level = sizeToLevel.get(line.fontSize);
        
        // Validate it's a real heading
        if (isValidHeading(text) && text.length >= 5) {
          // Check context - headings are usually followed by paragraphs
          const nextLine = index < lines.length - 1 ? lines[index + 1] : null;
          const prevLine = index > 0 ? lines[index - 1] : null;
          
          // Heading should be standalone (short) or have context
          if (text.length < 100) {
            // Check if next line is smaller (paragraph) or if previous was blank
            const isStandalone = !prevLine || 
                                (nextLine && nextLine.fontSize < line.fontSize) ||
                                (nextLine && nextLine.text.length > 40);
            
            if (isStandalone) {
              headings.push({
                level: `h${level}`,
                text: text
              });
            }
          }
        }
      }
    });
    
    // Remove duplicates and sort by page/position
    const uniqueHeadings = [];
    const seen = new Set();
    
    headings.forEach(heading => {
      const key = heading.text.toLowerCase().trim();
      if (!seen.has(key) && isValidHeading(heading.text)) {
        seen.add(key);
        uniqueHeadings.push(heading);
      }
    });
    
    return uniqueHeadings.length > 0 ? uniqueHeadings : null;
    
  } catch (error) {
    console.error('Advanced PDF parsing error:', error.message);
    return null; // Return null to fall back to text-based method
  }
}

// Fallback function: Extract headings from PDF with better heuristics and filtering
function extractPdfHeadings(pdfData) {
  const headings = [];
  const text = pdfData.text;
  const lines = text.split('\n').filter(line => line.trim());
  
  lines.forEach((line, index) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.length < 3) return;
    
    // Skip very long lines (likely paragraphs)
    if (trimmed.length > 120) return;
    
    // STRICT: Only accept clearly structured headings
    
    // 1. Numbered headings with clear structure (1. Title, 1.1 Subtitle, etc.)
    const numberedHeadingMatch = trimmed.match(/^(\d+\.)+\s+([A-Z][^.,;]{5,})$/);
    if (numberedHeadingMatch) {
      const level = numberedHeadingMatch[1].split('.').length - 1;
      const headingText = numberedHeadingMatch[2].trim();
      
      if (isValidHeading(headingText) && headingText.length >= 5) {
        const headingLevel = Math.min(Math.max(level, 1), 6);
        headings.push({
          level: `h${headingLevel}`,
          text: headingText
        });
      }
      return;
    }
    
    // 2. Clear chapter/section prefixes with substantial content
    const headingPrefixes = [
      { pattern: /^(chapter|part)\s+\d+[:.\s]+([A-Z][^.,;]{10,})$/i, level: 1, minLength: 10 },
      { pattern: /^section\s+\d+[:.\s]+([A-Z][^.,;]{8,})$/i, level: 2, minLength: 8 },
      { pattern: /^appendix\s+[a-z\d]+[:.\s]+([A-Z][^.,;]{8,})$/i, level: 1, minLength: 8 }
    ];
    
    for (const { pattern, level, minLength } of headingPrefixes) {
      const match = trimmed.match(pattern);
      if (match) {
        const headingText = (match[2] || match[1] || trimmed).trim();
        if (isValidHeading(headingText) && headingText.length >= minLength) {
          headings.push({
            level: `h${level}`,
            text: headingText
          });
          return;
        }
      }
    }
    
    // 3. ALL CAPS headings (very strict - must be followed by paragraph)
    if (trimmed === trimmed.toUpperCase() && 
        trimmed.length >= 5 && 
        trimmed.length <= 80 &&
        !trimmed.match(/[=<>\[\](){}]/) &&  // No math symbols
        !trimmed.match(/^(FIG|TABLE|EQUATION|EQ)/)) {  // Not captions
      
      const nextLine = index < lines.length - 1 ? lines[index + 1].trim() : '';
      const prevLine = index > 0 ? lines[index - 1].trim() : '';
      
      // Must have context: empty/short before, paragraph after
      if ((!prevLine || prevLine.length < 30) && 
          nextLine && 
          nextLine.length > 50 &&
          nextLine === nextLine.toLowerCase()) {
        
        if (isValidHeading(trimmed)) {
          headings.push({
            level: 'h1',
            text: trimmed
          });
          return;
        }
      }
    }
    
    // 4. Title Case headings (very strict criteria)
    // Must be: Title Case, reasonable length, no math, followed by paragraph
    if (trimmed.match(/^[A-Z][a-z]+(\s+[A-Z][a-z]+){1,}(\s+[a-z]+)*\s*$/) &&
        trimmed.length >= 10 &&
        trimmed.length <= 80 &&
        !trimmed.match(/[=<>\[\](){}]/)) {
      
      const nextLine = index < lines.length - 1 ? lines[index + 1].trim() : '';
      const prevLine = index > 0 ? lines[index - 1].trim() : '';
      
      // Context: empty/short before, substantial paragraph after
      if ((!prevLine || prevLine.length < 30) && 
          nextLine && 
          nextLine.length > 40 &&
          !nextLine.match(/^[A-Z][a-z]+(\s+[A-Z][a-z]+)*\s*$/)) {  // Next is not title case
        
        if (isValidHeading(trimmed)) {
          headings.push({
            level: 'h2',
            text: trimmed
          });
          return;
        }
      }
    }
  });
  
  // Remove duplicates and filter out false positives
  const uniqueHeadings = [];
  const seen = new Set();
  
  headings.forEach(heading => {
    const key = heading.text.toLowerCase().trim();
    
    // Final validation
    if (!isValidHeading(heading.text)) {
      return;
    }
    
    // Skip duplicates
    if (!seen.has(key)) {
      seen.add(key);
      uniqueHeadings.push(heading);
    }
  });
  
  return uniqueHeadings;
}

// Upload endpoint
app.post('/upload', upload.single('file'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }

  const filePath = req.file.path;
  const fileExt = path.extname(req.file.originalname).toLowerCase();
  let result = {
    filename: req.file.originalname,
    totalPages: null,
    headings: []
  };

  try {
    if (fileExt === '.pdf') {
      const dataBuffer = await fs.readFile(filePath);
      let headings = [];

      // 1) Try advanced font-size based extraction (non-fatal on error)
      try {
        const advancedHeadings = await extractPdfHeadingsAdvanced(dataBuffer);
        if (advancedHeadings && advancedHeadings.length > 0) {
          headings = advancedHeadings;
        }
      } catch (advErr) {
        console.error('Advanced PDF heading extraction failed:', advErr.message);
      }

      // 2) Always try to get page count + fallback headings via pdf-parse,
      //    but swallow errors like \"bad XRef entry\" so the request still succeeds.
      try {
        const pdfData = await pdfParse(dataBuffer);
        result.totalPages = pdfData.numpages || null;

        if (!headings || headings.length === 0) {
          headings = extractPdfHeadings(pdfData);
        }
      } catch (parseErr) {
        console.error('pdf-parse failed (non-fatal):', parseErr.message);
        // Keep totalPages as null and use whatever headings we already have.
      }

      result.headings = headings || [];
      
    } else if (fileExt === '.docx') {
      // Parse DOCX
      const dataBuffer = await fs.readFile(filePath);
      
      // Use improved DOCX heading extraction
      result.headings = await extractDocxHeadings(dataBuffer);
      
      // DOCX doesn't have a page count concept, so totalPages remains null
    }

    // Clean up uploaded file
    await fs.unlink(filePath);

    res.json(result);
  } catch (error) {
    // Clean up on error
    try {
      await fs.unlink(filePath);
    } catch (unlinkError) {
      console.error('Error deleting file:', unlinkError);
    }
    
    console.error('Error parsing file:', error);
    res.status(500).json({ error: 'Error parsing file: ' + error.message });
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

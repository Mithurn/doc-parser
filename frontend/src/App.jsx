import { useState, useRef } from 'react'
import './App.css'
import TargetCursor from './TargetCursor'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'

function App() {
  const [file, setFile] = useState(null)
  const [isDragging, setIsDragging] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const fileInputRef = useRef(null)

  const handleFileSelect = (selectedFile) => {
    const validTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
    const validExtensions = ['.pdf', '.docx']
    const extension = selectedFile.name.toLowerCase().slice(selectedFile.name.lastIndexOf('.'))
    
    if (!validTypes.includes(selectedFile.type) && !validExtensions.includes(extension)) {
      setError('Please upload a PDF or DOCX file')
      return
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      setError('File size must be less than 10MB')
      return
    }

    setFile(selectedFile)
    setError(null)
    setResult(null)
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setIsDragging(false)
    
    const droppedFile = e.dataTransfer.files[0]
    if (droppedFile) {
      handleFileSelect(droppedFile)
    }
  }

  const handleDragOver = (e) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = (e) => {
    e.preventDefault()
    setIsDragging(false)
  }

  const handleUpload = async () => {
    if (!file) return

    setIsUploading(true)
    setError(null)
    setResult(null)

    const formData = new FormData()
    formData.append('file', file)

    try {
      const response = await fetch(`${API_URL}/upload`, {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Upload failed')
      }

      const data = await response.json()
      setResult(data)
    } catch (err) {
      setError(err.message || 'An error occurred while uploading the file')
    } finally {
      setIsUploading(false)
    }
  }

  const handleReset = () => {
    setFile(null)
    setResult(null)
    setError(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  return (
    <div className="app">
      <TargetCursor spinDuration={2} hideDefaultCursor={true} parallaxOn={true} />
      {/* Hero Section */}
      <section className="hero">
        <div className="hero-content">
          <div className="hero-badge">
            <span>Document Intelligence</span>
          </div>
          <h1 className="hero-title">
            Upload, Parse, Preview
          </h1>
          <p className="hero-subtitle">
            Extract structure from your PDF and DOCX files in seconds. 
            Get page counts, headings, and more with a simple upload.
          </p>
        </div>
      </section>

      {/* Main Content */}
      <section className="main-content">
        <div className="container">
          {/* Upload Card */}
          <div className="upload-card cursor-target">
            {!result ? (
              <>
                <div
                  className={`upload-area cursor-target ${isDragging ? 'dragging' : ''}`}
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.docx"
                    onChange={(e) => e.target.files[0] && handleFileSelect(e.target.files[0])}
                    style={{ display: 'none' }}
                  />
                  
                  <div className="upload-icon">
                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                      <polyline points="17 8 12 3 7 8" />
                      <line x1="12" y1="3" x2="12" y2="15" />
                    </svg>
                  </div>
                  
                  <h3 className="upload-title">
                    {file ? file.name : 'Drop your file here or click to browse'}
                  </h3>
                  <p className="upload-subtitle">
                    Supports PDF and DOCX files up to 10MB
                  </p>
                  
                  {file && (
                    <div className="file-info">
                      <span className="file-size">
                        {(file.size / 1024 / 1024).toFixed(2)} MB
                      </span>
                    </div>
                  )}
                </div>

                {error && (
                  <div className="error-message">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="12" cy="12" r="10" />
                      <line x1="12" y1="8" x2="12" y2="12" />
                      <line x1="12" y1="16" x2="12.01" y2="16" />
                    </svg>
                    {error}
                  </div>
                )}

                {file && !error && (
                  <div className="upload-actions">
                    <button
                      className="btn btn-secondary"
                      onClick={handleReset}
                      disabled={isUploading}
                    >
                      Cancel
                    </button>
                    <button
                      className="btn btn-primary cursor-target"
                      onClick={handleUpload}
                      disabled={isUploading}
                    >
                      {isUploading ? (
                        <>
                          <svg className="spinner" width="16" height="16" viewBox="0 0 24 24" fill="none">
                            <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" strokeDasharray="32" strokeDashoffset="32">
                              <animate attributeName="stroke-dasharray" dur="2s" values="0 32;16 16;0 32;0 32" repeatCount="indefinite" />
                              <animate attributeName="stroke-dashoffset" dur="2s" values="0;-16;-32;-32" repeatCount="indefinite" />
                            </circle>
                          </svg>
                          Uploading...
                        </>
                      ) : (
                        'Upload & Parse'
                      )}
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="result-container">
                <div className="result-header">
                  <h2 className="result-title">Parsing Results</h2>
                  <button className="btn-icon" onClick={handleReset} aria-label="Reset">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                  </button>
                </div>

                <div className="result-content">
                  <div className="result-item">
                    <span className="result-label">Filename</span>
                    <span className="result-value">{result.filename}</span>
                  </div>

                  {result.totalPages !== null && (
                    <div className="result-item">
                      <span className="result-label">Total Pages</span>
                      <span className="result-value">{result.totalPages}</span>
                    </div>
                  )}

                  {result.headings && result.headings.length > 0 && (
                    <div className="result-item result-headings">
                      <span className="result-label">Headings ({result.headings.length})</span>
                      <div className="headings-list">
                        {result.headings.map((heading, index) => (
                          <div key={index} className="heading-item">
                            <span className="heading-level">{heading.level.toUpperCase()}</span>
                            <span className="heading-text">{heading.text}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {(!result.headings || result.headings.length === 0) && (
                    <div className="result-item">
                      <span className="result-label">Headings</span>
                      <span className="result-value">No headings found</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Features Section */}
          <div className="features-grid">
            <div className="feature-card cursor-target">
              <div className="feature-icon">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                </svg>
              </div>
              <h3 className="feature-title">PDF & DOCX Support</h3>
              <p className="feature-description">
                Upload and parse both PDF and DOCX files with automatic format detection and intelligent structure extraction.
              </p>
            </div>

            <div className="feature-card cursor-target">
              <div className="feature-icon">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                  <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                </svg>
              </div>
              <h3 className="feature-title">Extract Headings</h3>
              <p className="feature-description">
                Automatically extract document structure and heading hierarchy using advanced font-size analysis and pattern recognition.
              </p>
            </div>

            <div className="feature-card cursor-target">
              <div className="feature-icon">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
              </div>
              <h3 className="feature-title">Fast Processing</h3>
              <p className="feature-description">
                Get instant results with our optimized parsing engine powered by advanced PDF.js technology for quick document analysis.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

export default App

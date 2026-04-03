import { useEffect, useMemo, useState } from "react";
import { deleteFile, fetchFiles, uploadFile } from "./api/files.js";
import { formatBytes, formatDate } from "./utils/format.js";

const initialFeedback = {
  type: "",
  message: ""
};

const getFileTone = (type = "") => {
  if (type.startsWith("image/")) {
    return { label: "Image", icon: "IMG", className: "tone-image" };
  }

  if (type.includes("pdf")) {
    return { label: "PDF", icon: "PDF", className: "tone-document" };
  }

  if (type.includes("zip") || type.includes("compressed")) {
    return { label: "Archive", icon: "ZIP", className: "tone-archive" };
  }

  if (type.includes("sheet") || type.includes("excel") || type.includes("csv")) {
    return { label: "Sheet", icon: "XLS", className: "tone-data" };
  }

  return { label: "File", icon: "DOC", className: "tone-document" };
};

function App() {
  const [files, setFiles] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [feedback, setFeedback] = useState(initialFeedback);
  const [deletingId, setDeletingId] = useState("");
  const [isDragActive, setIsDragActive] = useState(false);

  const imageCount = useMemo(
    () => files.filter((file) => file.type.startsWith("image/")).length,
    [files]
  );

  const totalStorage = useMemo(
    () => files.reduce((sum, file) => sum + file.size, 0),
    [files]
  );

  const selectedTone = useMemo(() => getFileTone(selectedFile?.type), [selectedFile]);

  const selectedPreview = useMemo(() => {
    if (!selectedFile || !selectedFile.type.startsWith("image/")) {
      return null;
    }

    return URL.createObjectURL(selectedFile);
  }, [selectedFile]);

  useEffect(() => {
    loadFiles();
  }, []);

  useEffect(() => {
    return () => {
      if (selectedPreview) {
        URL.revokeObjectURL(selectedPreview);
      }
    };
  }, [selectedPreview]);

  const loadFiles = async () => {
    try {
      setIsLoading(true);
      const data = await fetchFiles();
      setFiles(data);
    } catch (error) {
      setFeedback({ type: "error", message: error.message });
    } finally {
      setIsLoading(false);
    }
  };

  const selectFile = (file) => {
    setSelectedFile(file);
    setUploadProgress(0);
    setFeedback(initialFeedback);
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0] || null;
    selectFile(file);
  };

  const handleDragOver = (event) => {
    event.preventDefault();
    setIsDragActive(true);
  };

  const handleDragLeave = (event) => {
    event.preventDefault();
    setIsDragActive(false);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragActive(false);
    const file = event.dataTransfer.files?.[0] || null;
    selectFile(file);
  };

  const handleUpload = async (event) => {
    event.preventDefault();

    if (!selectedFile) {
      setFeedback({ type: "error", message: "Choose a file before uploading." });
      return;
    }

    try {
      setIsUploading(true);
      setFeedback(initialFeedback);
      const created = await uploadFile(selectedFile, setUploadProgress);
      setFiles((current) => [created, ...current]);
      setSelectedFile(null);
      setUploadProgress(100);
      setFeedback({ type: "success", message: "Upload complete." });
      event.currentTarget.reset();
    } catch (error) {
      setFeedback({ type: "error", message: error.message });
    } finally {
      setIsUploading(false);
      setIsDragActive(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      setDeletingId(id);
      setFeedback(initialFeedback);
      await deleteFile(id);
      setFiles((current) => current.filter((file) => file.id !== id));
      setFeedback({ type: "success", message: "File removed." });
    } catch (error) {
      setFeedback({ type: "error", message: error.message });
    } finally {
      setDeletingId("");
    }
  };

  return (
    <main className="app-shell">
      <section className="workspace">
        <form className="upload-card panel-surface" onSubmit={handleUpload}>
          <div className="section-heading">
            <h1>Upload files</h1>
            <p>Drag and drop or choose a file from your device.</p>
          </div>

          <div className="stats-strip">
            <div className="metric-card metric-card-accent">
              <span className="metric-label">Files</span>
              <strong>{files.length}</strong>
            </div>
            <div className="metric-card">
              <span className="metric-label">Images</span>
              <strong>{imageCount}</strong>
            </div>
            <div className="metric-card">
              <span className="metric-label">Storage</span>
              <strong>{formatBytes(totalStorage)}</strong>
            </div>
          </div>

          <label
            className={`dropzone ${selectedFile ? "dropzone-selected" : ""} ${
              isDragActive ? "dropzone-active" : ""
            }`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            <input type="file" name="file" onChange={handleFileChange} />
            <div className="dropzone-badge">Upload</div>
            <span className="dropzone-title">
              {selectedFile ? "Ready to upload" : "Choose a file or drag it here"}
            </span>
            <span className="dropzone-subtitle">
              {selectedFile
                ? `${formatBytes(selectedFile.size)} | ${selectedFile.type || "Unknown type"}`
                : "Preview, metadata, and delete actions are available after upload."}
            </span>
          </label>

          <div className="selection-card">
            {selectedPreview ? (
              <img className="selected-preview" src={selectedPreview} alt="Selected preview" />
            ) : (
              <div className={`selected-fallback ${selectedTone.className}`}>
                <span>{selectedTone.icon}</span>
              </div>
            )}

            <div className="selection-copy">
              <div className="selection-tag">{selectedFile ? selectedTone.label : "No file selected"}</div>
              <h3>{selectedFile ? selectedFile.name : "Select a file to preview details"}</h3>
              <p>
                {selectedFile
                  ? "The file is ready to upload."
                  : "You can upload images, documents, archives, and spreadsheets."}
              </p>

              {selectedFile ? (
                <dl className="selection-meta">
                  <div>
                    <dt>Size</dt>
                    <dd>{formatBytes(selectedFile.size)}</dd>
                  </div>
                  <div>
                    <dt>Type</dt>
                    <dd>{selectedFile.type || "Unknown type"}</dd>
                  </div>
                </dl>
              ) : null}
            </div>
          </div>

          {isUploading ? (
            <div className="progress-block">
              <div className="progress-label">
                <span>Uploading</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${uploadProgress}%` }} />
              </div>
            </div>
          ) : null}

          {feedback.message ? (
            <div className={`feedback feedback-${feedback.type}`}>{feedback.message}</div>
          ) : null}

          <button className="primary-button upload-button" type="submit" disabled={isUploading}>
            {isUploading ? "Uploading..." : "Upload"}
          </button>
        </form>

        <section className="list-card panel-surface">
          <div className="vault-header">
            <div className="section-heading">
              <h2>Files</h2>
              <p>Uploaded files with preview, size, type, and delete action.</p>
            </div>
            <div className="vault-pill">{files.length} items</div>
          </div>

          {isLoading ? (
            <div className="empty-state">Loading files...</div>
          ) : files.length === 0 ? (
            <div className="empty-state empty-state-rich">
              <strong>No files yet.</strong>
              <span>Upload a file to populate the list.</span>
            </div>
          ) : (
            <div className="file-grid">
              {files.map((file) => {
                const tone = getFileTone(file.type);

                return (
                  <article className="file-card" key={file.id}>
                    <div className="file-visual">
                      {file.type.startsWith("image/") ? (
                        <img className="file-preview" src={file.url} alt={file.name} />
                      ) : (
                        <div className={`file-preview file-preview-fallback ${tone.className}`}>
                          <span>{tone.icon}</span>
                        </div>
                      )}
                      <div className="file-chip">{tone.label}</div>
                    </div>

                    <div className="file-body">
                      <div className="file-copy">
                        <h3 title={file.name}>{file.name}</h3>
                        <p>{file.type || "Unknown type"}</p>
                      </div>

                      <dl className="file-meta">
                        <div>
                          <dt>Size</dt>
                          <dd>{formatBytes(file.size)}</dd>
                        </div>
                        <div>
                          <dt>Added</dt>
                          <dd>{formatDate(file.createdAt)}</dd>
                        </div>
                      </dl>

                      <div className="file-actions">
                        <a className="secondary-link" href={file.url} target="_blank" rel="noreferrer">
                          Open
                        </a>
                        <button
                          type="button"
                          className="danger-button"
                          onClick={() => handleDelete(file.id)}
                          disabled={deletingId === file.id}
                        >
                          {deletingId === file.id ? "Deleting..." : "Delete"}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </section>
    </main>
  );
}

export default App;

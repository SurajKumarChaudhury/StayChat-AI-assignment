import { useEffect, useMemo, useState } from "react";
import {
  clearStoredToken,
  createFolder,
  deleteFile,
  defaultDemoAccount,
  fetchDemoCredentials,
  fetchCurrentUser,
  fetchFiles,
  fetchFolders,
  getStoredToken,
  login,
  logout,
  setStoredToken,
  signup,
  uploadFile
} from "./api/files.js";
import { formatBytes, formatDate } from "./utils/format.js";

const initialFeedback = {
  type: "",
  message: ""
};

const initialUsage = {
  usedBytes: 0,
  limitBytes: 100 * 1024 * 1024
};

const sortOptions = [
  { value: "date-desc", label: "Newest first" },
  { value: "date-asc", label: "Oldest first" },
  { value: "name-asc", label: "Name A-Z" },
  { value: "name-desc", label: "Name Z-A" },
  { value: "size-desc", label: "Largest first" },
  { value: "size-asc", label: "Smallest first" }
];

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

const sortFiles = (items, sortMode) => {
  const sorted = [...items];

  sorted.sort((left, right) => {
    switch (sortMode) {
      case "date-asc":
        return new Date(left.createdAt) - new Date(right.createdAt);
      case "name-asc":
        return left.name.localeCompare(right.name);
      case "name-desc":
        return right.name.localeCompare(left.name);
      case "size-desc":
        return right.size - left.size;
      case "size-asc":
        return left.size - right.size;
      case "date-desc":
      default:
        return new Date(right.createdAt) - new Date(left.createdAt);
    }
  });

  return sorted;
};

function App() {
  const [token, setToken] = useState(() => getStoredToken());
  const [authReady, setAuthReady] = useState(false);
  const [authMode, setAuthMode] = useState("login");
  const [authForm, setAuthForm] = useState({ username: "", password: "" });
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [user, setUser] = useState(null);
  const [sessionRestoreError, setSessionRestoreError] = useState("");
  const [demoAccount, setDemoAccount] = useState(defaultDemoAccount);
  const [files, setFiles] = useState([]);
  const [folders, setFolders] = useState([]);
  const [usage, setUsage] = useState(initialUsage);
  const [selectedFolderId, setSelectedFolderId] = useState("all");
  const [selectedUploadFolderId, setSelectedUploadFolderId] = useState("");
  const [viewMode, setViewMode] = useState("grid");
  const [sortMode, setSortMode] = useState("date-desc");
  const [selectedFile, setSelectedFile] = useState(null);
  const [isLoadingFiles, setIsLoadingFiles] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [feedback, setFeedback] = useState(initialFeedback);
  const [authFeedback, setAuthFeedback] = useState(initialFeedback);
  const [deletingId, setDeletingId] = useState("");
  const [isDragActive, setIsDragActive] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [uploadInputKey, setUploadInputKey] = useState(0);

  const selectedPreview = useMemo(() => {
    if (!selectedFile || !selectedFile.type.startsWith("image/")) {
      return null;
    }

    return URL.createObjectURL(selectedFile);
  }, [selectedFile]);

  const selectedTone = useMemo(() => getFileTone(selectedFile?.type), [selectedFile]);
  const displayedFiles = useMemo(() => sortFiles(files, sortMode), [files, sortMode]);
  const selectedFolder = useMemo(
    () => folders.find((folder) => folder.id === selectedFolderId) || null,
    [folders, selectedFolderId]
  );

  const usedPercentage = Math.min(100, Math.round((usage.usedBytes / Math.max(usage.limitBytes, 1)) * 100));
  const remainingBytes = Math.max(usage.limitBytes - usage.usedBytes, 0);
  const projectedUsage = usage.usedBytes + (selectedFile?.size || 0);
  const quotaReached = usage.usedBytes >= usage.limitBytes;
  const exceedsQuota = projectedUsage > usage.limitBytes;
  const uploadDisabled = !selectedFile || isUploading || exceedsQuota;

  useEffect(() => {
    return () => {
      if (selectedPreview) {
        URL.revokeObjectURL(selectedPreview);
      }
    };
  }, [selectedPreview]);

  useEffect(() => {
    let ignore = false;

    const loadDemoCredentials = async () => {
      try {
        const data = await fetchDemoCredentials();
        if (!ignore) {
          setDemoAccount(data);
        }
      } catch (_error) {
        if (!ignore) {
          setDemoAccount(defaultDemoAccount);
        }
      }
    };

    loadDemoCredentials();

    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    if (!token) {
      setAuthReady(true);
      setUser(null);
      setSessionRestoreError("");
      return;
    }

    let ignore = false;

    const hydrateSession = async () => {
      try {
        const data = await fetchCurrentUser(token);
        if (!ignore) {
          setUser(data.user);
          setSessionRestoreError("");
        }
      } catch (error) {
        if (!ignore && error.status === 401) {
          clearStoredToken();
          setToken("");
          setUser(null);
          setSessionRestoreError("");
        }

        if (!ignore && error.status !== 401) {
          setSessionRestoreError(
            "Could not restore your session right now. Please refresh after the backend is ready."
          );
        }
      } finally {
        if (!ignore) {
          setAuthReady(true);
        }
      }
    };

    hydrateSession();

    return () => {
      ignore = true;
    };
  }, [token]);

  useEffect(() => {
    if (!user || !token) {
      return;
    }

    let ignore = false;

    const loadFolders = async () => {
      try {
        const data = await fetchFolders(token);
        if (!ignore) {
          setFolders(data);
        }
      } catch (error) {
        if (!ignore) {
          setFeedback({ type: "error", message: error.message });
        }
      }
    };

    loadFolders();

    return () => {
      ignore = true;
    };
  }, [user, token]);

  useEffect(() => {
    if (!user || !token) {
      return;
    }

    let ignore = false;

    const loadFiles = async () => {
      try {
        setIsLoadingFiles(true);
        const data = await fetchFiles(token, selectedFolderId === "all" ? "" : selectedFolderId);
        if (!ignore) {
          setFiles(data.files);
          setUsage(data.usage);
        }
      } catch (error) {
        if (!ignore) {
          setFeedback({ type: "error", message: error.message });
        }
      } finally {
        if (!ignore) {
          setIsLoadingFiles(false);
        }
      }
    };

    loadFiles();

    return () => {
      ignore = true;
    };
  }, [user, token, selectedFolderId]);

  const resetVaultState = () => {
    setFiles([]);
    setFolders([]);
    setUsage(initialUsage);
    setSelectedFolderId("all");
    setSelectedUploadFolderId("");
    setSelectedFile(null);
    setUploadProgress(0);
    setFeedback(initialFeedback);
  };

  const handleAuthSubmit = async (event) => {
    event.preventDefault();
    setAuthSubmitting(true);
    setAuthFeedback(initialFeedback);

    try {
      const action = authMode === "login" ? login : signup;
      const data = await action(authForm);
      setStoredToken(data.token);
      setToken(data.token);
      setUser(data.user);
      setSessionRestoreError("");
      setAuthForm({ username: "", password: "" });
    } catch (error) {
      setAuthFeedback({ type: "error", message: error.message });
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogout = async () => {
    try {
      if (token) {
        await logout(token).catch(() => {});
      }
    } finally {
      clearStoredToken();
      setToken("");
      setUser(null);
      resetVaultState();
    }
  };

  const handleUseDemo = () => {
    setAuthMode("login");
    setAuthForm(demoAccount);
    setAuthFeedback(initialFeedback);
  };

  const selectFile = (file) => {
    setSelectedFile(file);
    setUploadProgress(0);
    setFeedback(initialFeedback);
  };

  const handleFileChange = (event) => {
    selectFile(event.target.files?.[0] || null);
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
    selectFile(event.dataTransfer.files?.[0] || null);
  };

  const handleUpload = async (event) => {
    event.preventDefault();

    if (uploadDisabled || !token) {
      return;
    }

    try {
      setIsUploading(true);
      setFeedback(initialFeedback);
      const data = await uploadFile({
        file: selectedFile,
        folderId: selectedUploadFolderId,
        token,
        onProgress: setUploadProgress
      });

      const belongsToCurrentFolder =
        selectedFolderId === "all" || (data.file.folder?.id || "") === selectedFolderId;

      if (belongsToCurrentFolder) {
        setFiles((current) => [data.file, ...current]);
      }

      setUsage(data.usage);
      setSelectedFile(null);
      setUploadInputKey((current) => current + 1);
      setUploadProgress(100);
      setFeedback({ type: "success", message: "Upload complete." });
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
      const data = await deleteFile(id, token);
      setFiles((current) => current.filter((file) => file.id !== id));
      setUsage(data.usage);
      setFeedback({ type: "success", message: "File removed." });
    } catch (error) {
      setFeedback({ type: "error", message: error.message });
    } finally {
      setDeletingId("");
    }
  };

  const handleCreateFolder = async (event) => {
    event.preventDefault();
    const name = newFolderName.trim();

    if (!name) {
      return;
    }

    try {
      setIsCreatingFolder(true);
      setFeedback(initialFeedback);
      const folder = await createFolder({ name }, token);
      setFolders((current) => [...current, folder].sort((left, right) => left.name.localeCompare(right.name)));
      setNewFolderName("");
      setSelectedUploadFolderId(folder.id);
      setFeedback({ type: "success", message: "Folder created." });
    } catch (error) {
      setFeedback({ type: "error", message: error.message });
    } finally {
      setIsCreatingFolder(false);
    }
  };

  if (!authReady) {
    return (
      <main className="auth-shell">
        <div className="auth-card">
          <strong>Loading vault...</strong>
        </div>
      </main>
    );
  }

  if (!user) {
    if (token && sessionRestoreError) {
      return (
        <main className="auth-shell">
          <section className="auth-card auth-card-form">
            <div className="auth-copy">
              <p className="overline">Vault</p>
              <h1>Restoring session...</h1>
              <p>{sessionRestoreError}</p>
            </div>
            <button
              type="button"
              className="primary-button auth-submit"
              onClick={() => window.location.reload()}
            >
              Retry
            </button>
            <button
              type="button"
              className="ghost-button auth-submit"
              onClick={() => {
                clearStoredToken();
                setToken("");
                setUser(null);
                setSessionRestoreError("");
              }}
            >
              Back to login
            </button>
          </section>
        </main>
      );
    }

    return (
      <main className="auth-shell">
        <section className="auth-card auth-card-primary">
          <div className="auth-copy">
            <p className="overline">Secure Vault</p>
            <h1>Sign in to your personal file space.</h1>
            <p>Demo access is ready for review.</p>
          </div>

          <div className="demo-card">
            <span className="demo-label">Demo account</span>
            <strong>{demoAccount.username}</strong>
            <span>{demoAccount.password}</span>
            <button type="button" className="ghost-button" onClick={handleUseDemo}>
              Use demo credentials
            </button>
          </div>
        </section>

        <section className="auth-card auth-card-form">
          <div className="auth-tabs">
            <button
              type="button"
              className={authMode === "login" ? "tab-button tab-button-active" : "tab-button"}
              onClick={() => setAuthMode("login")}
            >
              Login
            </button>
            <button
              type="button"
              className={authMode === "signup" ? "tab-button tab-button-active" : "tab-button"}
              onClick={() => setAuthMode("signup")}
            >
              Create account
            </button>
          </div>

          <form className="auth-form" onSubmit={handleAuthSubmit}>
            <label>
              <span>Username</span>
              <input
                type="text"
                value={authForm.username}
                onChange={(event) => setAuthForm((current) => ({ ...current, username: event.target.value }))}
                placeholder="username"
                autoComplete="username"
              />
            </label>

            <label>
              <span>Password</span>
              <input
                type="password"
                value={authForm.password}
                onChange={(event) => setAuthForm((current) => ({ ...current, password: event.target.value }))}
                placeholder="password"
                autoComplete={authMode === "login" ? "current-password" : "new-password"}
              />
            </label>

            {authFeedback.message ? (
              <div className={`feedback feedback-${authFeedback.type}`}>{authFeedback.message}</div>
            ) : null}

            <button className="primary-button auth-submit" type="submit" disabled={authSubmitting}>
              {authSubmitting ? "Please wait..." : authMode === "login" ? "Login" : "Create account"}
            </button>
          </form>
        </section>
      </main>
    );
  }

  return (
    <main className="vault-shell">
      <aside className="sidebar panel">
        <div className="sidebar-header">
          <div>
            <p className="overline">Vault</p>
            <h1>{user.username}</h1>
          </div>
          <button type="button" className="ghost-button" onClick={handleLogout}>
            Logout
          </button>
        </div>

        <section className="storage-card">
          <div className="storage-heading">
            <span>Storage used</span>
            <strong>{usedPercentage}%</strong>
          </div>
          <div className="storage-track">
            <div className="storage-fill" style={{ width: `${usedPercentage}%` }} />
          </div>
          <div className="storage-meta">
            <span>{formatBytes(usage.usedBytes)} used</span>
            <span>{formatBytes(remainingBytes)} left</span>
          </div>
          {quotaReached ? <p className="quota-alert">Quota reached. Delete files to upload more.</p> : null}
        </section>

        <section className="folder-panel">
          <div className="panel-header">
            <h2>Folders</h2>
          </div>

          <div className="folder-list">
            <button
              type="button"
              className={selectedFolderId === "all" ? "folder-item folder-item-active" : "folder-item"}
              onClick={() => setSelectedFolderId("all")}
            >
              <span>All files</span>
            </button>

            {folders.map((folder) => (
              <button
                type="button"
                key={folder.id}
                className={selectedFolderId === folder.id ? "folder-item folder-item-active" : "folder-item"}
                onClick={() => setSelectedFolderId(folder.id)}
              >
                <span>{folder.name}</span>
              </button>
            ))}
          </div>

          <form className="folder-create" onSubmit={handleCreateFolder}>
            <input
              type="text"
              value={newFolderName}
              onChange={(event) => setNewFolderName(event.target.value)}
              placeholder="New folder"
            />
            <button type="submit" className="ghost-button" disabled={isCreatingFolder}>
              {isCreatingFolder ? "Adding..." : "Add"}
            </button>
          </form>
        </section>
      </aside>

      <section className="vault-main">
        <header className="toolbar panel">
          <div className="toolbar-copy">
            <p className="overline">Workspace</p>
            <h2>{selectedFolder ? selectedFolder.name : "All files"}</h2>
            <span>{displayedFiles.length} items visible</span>
          </div>

          <div className="toolbar-controls">
            <div className="segment-control">
              <button
                type="button"
                className={viewMode === "grid" ? "segment-button segment-button-active" : "segment-button"}
                onClick={() => setViewMode("grid")}
              >
                Grid
              </button>
              <button
                type="button"
                className={viewMode === "list" ? "segment-button segment-button-active" : "segment-button"}
                onClick={() => setViewMode("list")}
              >
                List
              </button>
            </div>

            <select value={sortMode} onChange={(event) => setSortMode(event.target.value)}>
              {sortOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </header>

        <section className="upload-panel panel">
          <div className="upload-panel-header">
            <div>
              <p className="overline">Upload</p>
              <h3>Place files into your vault</h3>
            </div>

            <div className="upload-target">
              <label htmlFor="folder-target">Target folder</label>
              <select
                id="folder-target"
                value={selectedUploadFolderId}
                onChange={(event) => setSelectedUploadFolderId(event.target.value)}
              >
                <option value="">No folder</option>
                {folders.map((folder) => (
                  <option key={folder.id} value={folder.id}>
                    {folder.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <form className="upload-layout" onSubmit={handleUpload}>
            <label
              className={`dropzone ${selectedFile ? "dropzone-selected" : ""} ${
                isDragActive ? "dropzone-active" : ""
              }`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              <input key={uploadInputKey} type="file" name="file" onChange={handleFileChange} />
              <div className="dropzone-badge">Drag or browse</div>
              <span className="dropzone-title">
                {selectedFile ? "Ready to upload" : "Drop a file here or click to browse"}
              </span>
              <span className="dropzone-subtitle">
                {selectedFile
                  ? `${formatBytes(selectedFile.size)} | ${selectedFile.type || "Unknown type"}`
                  : "Images, documents, archives, and sheets can be stored here."}
              </span>
            </label>

            {selectedFile ? (
              <div className="selection-card">
                {selectedPreview ? (
                  <img className="selected-preview" src={selectedPreview} alt="Selected preview" />
                ) : (
                  <div className={`selected-fallback ${selectedTone.className}`}>
                    <span>{selectedTone.icon}</span>
                  </div>
                )}

                <div className="selection-copy">
                  <div className="selection-tag">{selectedTone.label}</div>
                  <h3>{selectedFile.name}</h3>
                  <p>Preview the file, confirm the target folder, then upload.</p>

                  <dl className="selection-meta">
                    <div>
                      <dt>Size</dt>
                      <dd>{formatBytes(selectedFile.size)}</dd>
                    </div>
                    <div>
                      <dt>Quota after upload</dt>
                      <dd>
                        {formatBytes(Math.min(projectedUsage, usage.limitBytes))} / {formatBytes(usage.limitBytes)}
                      </dd>
                    </div>
                  </dl>

                  {exceedsQuota ? (
                    <div className="feedback feedback-error">This upload would exceed your 100 MB account limit.</div>
                  ) : null}
                </div>
              </div>
            ) : null}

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

            <button className="primary-button upload-button" type="submit" disabled={uploadDisabled}>
              {isUploading ? "Uploading..." : "Upload file"}
            </button>
          </form>
        </section>

        <section className="browser panel">
          {isLoadingFiles ? (
            <div className="empty-state">Loading files...</div>
          ) : displayedFiles.length === 0 ? (
            <div className="empty-state empty-state-rich">
              <strong>No files in this view.</strong>
              <span>Upload a file or switch folders to populate the vault.</span>
            </div>
          ) : viewMode === "grid" ? (
            <div className="file-grid">
              {displayedFiles.map((file) => {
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
                        <p>{file.folder?.name || "No folder"}</p>
                      </div>

                      <dl className="file-meta">
                        <div>
                          <dt>Type</dt>
                          <dd>{file.type || "Unknown type"}</dd>
                        </div>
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
          ) : (
            <div className="list-view">
              <div className="list-head">
                <span>Name</span>
                <span>Folder</span>
                <span>Type</span>
                <span>Size</span>
                <span>Added</span>
                <span>Actions</span>
              </div>

              {displayedFiles.map((file) => {
                const tone = getFileTone(file.type);

                return (
                  <article className="list-row" key={file.id}>
                    <div className="list-name">
                      <div className={`list-icon ${tone.className}`}>{tone.icon}</div>
                      <div>
                        <strong>{file.name}</strong>
                      </div>
                    </div>
                    <span>{file.folder?.name || "No folder"}</span>
                    <span>{file.type || "Unknown type"}</span>
                    <span>{formatBytes(file.size)}</span>
                    <span>{formatDate(file.createdAt)}</span>
                    <div className="list-actions">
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

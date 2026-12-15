
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Cloud,
  HardDrive,
  Files,
  ArrowUpFromLine,
  RefreshCw,
  Search,
  FileText,
  FileImage,
  FileVideo,
  FileAudio,
  FileArchive,
  FileCode,
  FileSpreadsheet,
  Eye,
  CheckCircle2,
  Clock3,
  AlertCircle,
  ArrowUpRight,
  ShieldCheck,
  Globe2,
  Activity,
  X,
  Menu,
  UploadCloud,
  ChevronRight,
  Database,
  Zap,
} from "lucide-react";

import "./App.css";

const API = import.meta.env.VITE_API_URL;

function getFileIcon(name) {
  const ext = name.split(".").pop()?.toLowerCase();

  if (["jpg", "jpeg", "png", "gif", "webp", "svg"].includes(ext))
    return FileImage;

  if (["mp4", "mov", "avi", "mkv"].includes(ext))
    return FileVideo;

  if (["mp3", "wav", "ogg"].includes(ext))
    return FileAudio;

  if (["zip", "rar", "7z", "tar", "gz"].includes(ext))
    return FileArchive;

  if (["js", "jsx", "ts", "tsx", "html", "css", "json", "py"].includes(ext))
    return FileCode;

  if (["xls", "xlsx", "csv"].includes(ext))
    return FileSpreadsheet;

  return FileText;
}

function formatSize(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024)
    return `${(bytes / 1024).toFixed(1)} KB`;

  if (bytes < 1024 * 1024 * 1024)
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;

  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function formatDate(date) {
  return new Intl.DateTimeFormat("en", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function Status({ status }) {
  if (status === "COMPLETED") {
    return (
      <span className="status status-success">
        <CheckCircle2 size={14} />
        Replicated
      </span>
    );
  }

  if (status === "PENDING") {
    return (
      <span className="status status-pending">
        <Clock3 size={14} />
        Pending
      </span>
    );
  }

  if (status === "FAILED") {
    return (
      <span className="status status-failed">
        <AlertCircle size={14} />
        Failed
      </span>
    );
  }

  return (
    <span className="status status-unknown">
      <Activity size={14} />
      Checking
    </span>
  );
}

function App() {
  const [files, setFiles] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All files");
  const [dragging, setDragging] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);

  const inputRef = useRef(null);
  const messageTimer = useRef(null);

  const notify = (text) => {
    setMessage(text);
    clearTimeout(messageTimer.current);

    messageTimer.current = setTimeout(() => {
      setMessage("");
    }, 5000);
  };

  const fetchFiles = async () => {
    try {
      setLoading(true);

      const response = await fetch(`${API}/api/files`);

      if (!response.ok) {
        throw new Error("Unable to fetch files");
      }

      const data = await response.json();

      setFiles(Array.isArray(data) ? data : []);
    } catch (error) {
      notify(error.message || "Unable to connect to storage");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFiles();

    return () => clearTimeout(messageTimer.current);
  }, []);

  const totalSize = files.reduce(
    (sum, file) => sum + (Number(file.size) || 0),
    0
  );

  const completed = files.filter(
    (file) => file.replicationStatus === "COMPLETED"
  ).length;

  const pending = files.filter(
    (file) => file.replicationStatus === "PENDING"
  ).length;

  const failed = files.filter(
    (file) => file.replicationStatus === "FAILED"
  ).length;

  const filteredFiles = useMemo(() => {
    return files.filter((file) => {
      const matchesSearch = file.key
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesFilter =
        filter === "All files" ||
        (filter === "Replicated" &&
          file.replicationStatus === "COMPLETED") ||
        (filter === "Pending" &&
          file.replicationStatus === "PENDING") ||
        (filter === "Failed" &&
          file.replicationStatus === "FAILED");

      return matchesSearch && matchesFilter;
    });
  }, [files, search, filter]);

  const selectFile = (file) => {
    if (!file) return;

    setSelectedFile(file);
    notify("");
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      notify("Choose a file before uploading.");
      return;
    }

    try {
      setUploading(true);
      setMessage("");

      const formData = new FormData();
      formData.append("file", selectedFile);

      const response = await fetch(`${API}/api/files/upload`, {
        method: "POST",
        body: formData,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Upload failed");
      }

      setSelectedFile(null);

      if (inputRef.current) {
        inputRef.current.value = "";
      }

      notify("Your file has been uploaded successfully.");

      await fetchFiles();
    } catch (error) {
      notify(error.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleView = async (key) => {
    try {
      const response = await fetch(
        `${API}/api/files/view?key=${encodeURIComponent(key)}`
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to open file");
      }

      if (!result.url) {
        throw new Error("The server did not return a file URL");
      }

      window.open(result.url, "_blank", "noopener,noreferrer");
    } catch (error) {
      notify(error.message);
    }
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragging(false);

    const file = event.dataTransfer.files?.[0];

    if (file) {
      selectFile(file);
    }
  };

  const clearSelection = () => {
    setSelectedFile(null);

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  return (
    <div className="vault-app">

      {/* SIDEBAR */}

      <aside className={`sidebar ${mobileMenu ? "sidebar-open" : ""}`}>
        <div className="sidebar-brand">
          <div className="brand-mark">
            <Cloud size={23} />
          </div>

          <div>
            <h2>cloudvault</h2>
            <span>STORAGE WORKSPACE</span>
          </div>

          <button
            className="mobile-close"
            onClick={() => setMobileMenu(false)}
            aria-label="Close menu"
          >
            <X size={19} />
          </button>
        </div>

        <div className="workspace-label">WORKSPACE</div>

        <nav className="side-nav">
          <a href="#overview" className="nav-item active">
            <HardDrive size={18} />
            Overview
          </a>

          <a href="#library" className="nav-item">
            <Files size={18} />
            File library
            <span className="nav-count">{files.length}</span>
          </a>

          <a href="#upload" className="nav-item">
            <ArrowUpFromLine size={18} />
            Upload files
          </a>
        </nav>

        <div className="sidebar-divider" />

        <div className="workspace-label">INFRASTRUCTURE</div>

        <div className="region-card">
          <div className="region-card-top">
            <span className="region-indicator" />
            <span>Primary region</span>
            <CheckCircle2 size={15} />
          </div>

          <strong>Mumbai</strong>
          <small>ap-south-1</small>

          <div className="region-connection">
            <div className="connection-line" />
            <Globe2 size={15} />
            <span>Cross-region replication</span>
          </div>

          <div className="region-card-bottom">
            <span className="region-indicator green" />
            <span>US East destination</span>
          </div>
        </div>

        <div className="sidebar-bottom">
          <div className="security-icon">
            <ShieldCheck size={18} />
          </div>

          <div>
            <strong>Secure storage</strong>
            <p>Protected by AWS infrastructure</p>
          </div>
        </div>
      </aside>

      {/* MAIN */}

      <main className="main-area">

        <header className="topbar">
          <button
            className="mobile-menu"
            onClick={() => setMobileMenu(!mobileMenu)}
            aria-label="Toggle navigation"
          >
            <Menu size={21} />
          </button>

          <div className="breadcrumb">
            Workspace <ChevronRight size={14} />{" "}
            <strong>Overview</strong>
          </div>

          <div className="topbar-right">
            <span className="system-status">
              <span />
              Storage connected
            </span>

            <div className="avatar">CV</div>
          </div>
        </header>

        <div className="page-content" id="overview">

          {/* PAGE HEADING */}

          <section className="page-heading">
            <div>
              <div className="eyebrow">YOUR CLOUD, ORGANIZED</div>
              <h1>Good storage starts here.</h1>
              <p>
                Manage your files and monitor their journey across regions.
              </p>
            </div>

            <button
              className={`sync-button ${loading ? "syncing" : ""}`}
              onClick={fetchFiles}
              disabled={loading}
            >
              <RefreshCw size={16} />
              {loading ? "Syncing" : "Sync storage"}
            </button>
          </section>

          {/* STATS */}

          <section className="stats-grid">

            <article className="stat-card">
              <div className="stat-top">
                <span className="stat-label">Total files</span>
                <div className="stat-icon purple">
                  <Files size={18} />
                </div>
              </div>

              <div className="stat-value">{files.length}</div>

              <div className="stat-foot">
                <span className="stat-dot purple-dot" />
                Objects stored in primary bucket
              </div>
            </article>

            <article className="stat-card">
              <div className="stat-top">
                <span className="stat-label">Storage used</span>
                <div className="stat-icon blue">
                  <Database size={18} />
                </div>
              </div>

              <div className="stat-value">{formatSize(totalSize)}</div>

              <div className="stat-foot">
                Across all listed objects
              </div>
            </article>

            <article className="stat-card">
              <div className="stat-top">
                <span className="stat-label">Successfully replicated</span>
                <div className="stat-icon green">
                  <ShieldCheck size={18} />
                </div>
              </div>

              <div className="stat-value">
                {completed}
                <span className="stat-unit"> / {files.length}</span>
              </div>

              <div className="stat-foot">
                <span className="stat-dot green-dot" />
                {files.length
                  ? `${Math.round((completed / files.length) * 100)}% of files`
                  : "Waiting for files"}
              </div>
            </article>

          </section>

          {/* REPLICATION */}

          <section className="replication-panel">
            <div className="replication-heading">
              <div>
                <div className="eyebrow">GLOBAL INFRASTRUCTURE</div>
                <h2>Replication overview</h2>
                <p>Your objects are tracked across your configured regions.</p>
              </div>

              <div className="replication-live">
                <span />
                LIVE STATUS
              </div>
            </div>

            <div className="replication-flow">

              <div className="flow-region">
                <div className="flow-icon source-icon">
                  <Database size={22} />
                </div>

                <div>
                  <span>PRIMARY STORAGE</span>
                  <strong>Asia Pacific</strong>
                  <p>Mumbai · ap-south-1</p>
                </div>

                <span className="flow-check">
                  <CheckCircle2 size={16} />
                </span>
              </div>

              <div className="flow-connector">
                <div className="flow-line">
                  <span />
                </div>

                <div className="flow-caption">
                  <Zap size={12} />
                  Cross-region replication
                </div>
              </div>

              <div className="flow-region">
                <div className="flow-icon destination-icon">
                  <Globe2 size={22} />
                </div>

                <div>
                  <span>REPLICA STORAGE</span>
                  <strong>US East</strong>
                  <p>North Virginia · us-east-1</p>
                </div>

                <span className="flow-check">
                  <CheckCircle2 size={16} />
                </span>
              </div>

            </div>

            <div className="replication-footer">
              <div className="replication-metric">
                <span className="metric-dot green-dot" />
                <strong>{completed}</strong>
                <span>Replicated</span>
              </div>

              <div className="replication-metric">
                <span className="metric-dot amber-dot" />
                <strong>{pending}</strong>
                <span>Pending</span>
              </div>

              <div className="replication-metric">
                <span className="metric-dot red-dot" />
                <strong>{failed}</strong>
                <span>Failed</span>
              </div>
            </div>
          </section>

          {/* UPLOAD */}

          <section className="upload-section" id="upload">
            <div className="section-title">
              <div>
                <h2>Upload to your vault</h2>
                <p>Securely add a new object to your primary storage.</p>
              </div>

              <span className="section-step">01 / UPLOAD</span>
            </div>

            <div
              className={`dropzone ${dragging ? "dropzone-active" : ""} ${
                selectedFile ? "dropzone-selected" : ""
              }`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
            >
              {!selectedFile ? (
                <>
                  <div className="dropzone-illustration">
                    <div className="upload-cloud">
                      <UploadCloud size={28} />
                    </div>
                    <span className="orbit orbit-one" />
                    <span className="orbit orbit-two" />
                  </div>

                  <h3>
                    Drop your files here, or{" "}
                    <button
                      className="browse-button"
                      onClick={() => inputRef.current?.click()}
                    >
                      browse
                    </button>
                  </h3>

                  <p>
                    Files will be uploaded to your Mumbai S3 bucket.
                  </p>
                </>
              ) : (
                <>
                  <div className="selected-file-icon">
                    {(() => {
                      const Icon = getFileIcon(selectedFile.name);
                      return <Icon size={28} />;
                    })()}
                  </div>

                  <h3>{selectedFile.name}</h3>

                  <p>
                    {formatSize(selectedFile.size)} · Ready for upload
                  </p>

                  <button
                    className="remove-file"
                    onClick={clearSelection}
                  >
                    <X size={14} />
                    Remove selection
                  </button>
                </>
              )}

              <input
                ref={inputRef}
                type="file"
                hidden
                onChange={(e) => selectFile(e.target.files?.[0])}
              />

              <div className="dropzone-actions">
                <button
                  className="primary-action"
                  onClick={() =>
                    selectedFile
                      ? handleUpload()
                      : inputRef.current?.click()
                  }
                  disabled={uploading}
                >
                  {uploading ? (
                    <>
                      <RefreshCw size={16} className="spin-icon" />
                      Uploading file...
                    </>
                  ) : selectedFile ? (
                    <>
                      <ArrowUpFromLine size={16} />
                      Upload to S3
                    </>
                  ) : (
                    <>
                      <UploadCloud size={16} />
                      Select a file
                    </>
                  )}
                </button>

                <span className="upload-security">
                  <ShieldCheck size={14} />
                  Secure transfer
                </span>
              </div>

              {uploading && (
                <div className="upload-progress">
                  <span />
                </div>
              )}
            </div>
          </section>

          {/* LIBRARY */}

          <section className="library-section" id="library">

            <div className="library-heading">
              <div>
                <div className="eyebrow">YOUR CONTENT</div>
                <h2>File library</h2>
                <p>Browse and access objects stored in your bucket.</p>
              </div>

              <div className="library-count">
                {filteredFiles.length}{" "}
                {filteredFiles.length === 1 ? "object" : "objects"}
              </div>
            </div>

            <div className="library-toolbar">
              <div className="search-box">
                <Search size={17} />

                <input
                  type="text"
                  placeholder="Search files by name..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />

                {search && (
                  <button
                    onClick={() => setSearch("")}
                    aria-label="Clear search"
                  >
                    <X size={15} />
                  </button>
                )}
              </div>

              <div className="filter-tabs">
                {["All files", "Replicated", "Pending", "Failed"].map(
                  (item) => (
                    <button
                      key={item}
                      className={filter === item ? "filter-active" : ""}
                      onClick={() => setFilter(item)}
                    >
                      {item}
                    </button>
                  )
                )}
              </div>
            </div>

            <div className="library-table-wrap">

              {loading ? (
                <div className="library-loading">
                  <div className="loading-line" />
                  <div className="loading-line" />
                  <div className="loading-line" />
                  <span>Refreshing your library...</span>
                </div>
              ) : filteredFiles.length === 0 ? (
                <div className="library-empty">
                  <div>
                    <Files size={27} />
                  </div>

                  <h3>
                    {files.length
                      ? "No matching files"
                      : "Your library is waiting"}
                  </h3>

                  <p>
                    {files.length
                      ? "Try another search or change the selected filter."
                      : "Upload your first file to see it appear here."}
                  </p>
                </div>
              ) : (
                <table className="library-table">
                  <thead>
                    <tr>
                      <th>FILE NAME</th>
                      <th>SIZE</th>
                      <th>REPLICATION</th>
                      <th />
                    </tr>
                  </thead>

                  <tbody>
                    {filteredFiles.map((file, index) => {
                      const Icon = getFileIcon(file.key);

                      return (
                        <tr
                          key={file.key}
                          style={{
                            animationDelay: `${Math.min(index * 35, 350)}ms`,
                          }}
                          className="file-row"
                        >
                          <td>
                            <div className="file-cell">
                              <div className="file-type-icon">
                                <Icon size={19} />
                              </div>

                              <div className="file-info">
                                <strong title={file.key}>
                                  {file.key}
                                </strong>
                                <span>
                                  Object stored in S3
                                </span>
                              </div>
                            </div>
                          </td>

                          <td className="file-size">
                            {formatSize(file.size)}
                          </td>

                          <td>
                            <Status status={file.replicationStatus} />
                          </td>

                          <td>
                            <button
                              className="file-view"
                              onClick={() => handleView(file.key)}
                              title="Open file"
                            >
                              View
                              <ArrowUpRight size={15} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}

            </div>

            <div className="library-footer">
              <span>
                <ShieldCheck size={14} />
                Stored securely in Amazon S3
              </span>

              <button onClick={fetchFiles} disabled={loading}>
                <RefreshCw size={13} />
                Refresh library
              </button>
            </div>

          </section>

          {/* FOOTER */}

          <footer className="app-footer">
            <div className="footer-brand">
              <Cloud size={17} />
              CloudVault
            </div>

            <span>Designed for secure, distributed storage.</span>

            <span className="footer-version">
              AWS S3 · Cross-region replication
            </span>
          </footer>

        </div>
      </main>

      {/* TOAST */}

      {message && (
        <div className="toast-message">
          <div className="toast-icon">
            <CheckCircle2 size={17} />
          </div>

          <span>{message}</span>

          <button onClick={() => setMessage("")}>
            <X size={16} />
          </button>
        </div>
      )}

      {mobileMenu && (
        <button
          className="mobile-overlay"
          onClick={() => setMobileMenu(false)}
          aria-label="Close navigation"
        />
      )}

    </div>
  );
}

export default App;

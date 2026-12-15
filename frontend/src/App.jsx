

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  Upload,
  FileText,
  Eye,
  RefreshCw,
  Cloud,
  CheckCircle,
  Clock,
  AlertCircle,
  Search,
  HardDrive,
  Files,
  ArrowUpRight,
  X,
  CloudUpload,
  ShieldCheck,
  Database,
  Activity
} from "lucide-react";

import "./App.css";

const API = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

function App() {
  const [files, setFiles] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState(null);
  const [search, setSearch] = useState("");
  const [dragActive, setDragActive] = useState(false);

  const fileInputRef = useRef(null);

  // ---------------- FETCH FILES ----------------

  const fetchFiles = useCallback(async () => {
    try {
      setLoading(true);

      const response = await fetch(`${API}/api/files`);

      if (!response.ok) {
        throw new Error("Unable to fetch files from the server.");
      }

      const data = await response.json();

      if (!Array.isArray(data)) {
        throw new Error("Unexpected file list response from server.");
      }

      setFiles(data);
      setMessage(null);

    } catch (error) {
      setMessage({
        type: "error",
        text: error.message || "Something went wrong."
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFiles();
  }, [fetchFiles]);

  // ---------------- FILE SELECTION ----------------

  const selectFile = (file) => {
    if (!file) return;

    setSelectedFile(file);
    setMessage(null);
  };

  const handleFileChange = (event) => {
    selectFile(event.target.files?.[0]);
  };

  const handleDragOver = (event) => {
    event.preventDefault();
    setDragActive(true);
  };

  const handleDragLeave = (event) => {
    event.preventDefault();
    setDragActive(false);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragActive(false);

    const file = event.dataTransfer.files?.[0];

    if (file) {
      selectFile(file);
    }
  };

  const clearSelectedFile = () => {
    setSelectedFile(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // ---------------- UPLOAD FILE ----------------

  const handleUpload = async () => {
    if (!selectedFile) {
      setMessage({
        type: "error",
        text: "Please select a file before uploading."
      });
      return;
    }

    try {
      setUploading(true);
      setMessage(null);

      const formData = new FormData();
      formData.append("file", selectedFile);

      const response = await fetch(
        `${API}/api/files/upload`,
        {
          method: "POST",
          body: formData
        }
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          result.message || "File upload failed."
        );
      }

      setMessage({
        type: "success",
        text: "Your file was uploaded successfully!"
      });

      clearSelectedFile();

      await fetchFiles();

    } catch (error) {
      setMessage({
        type: "error",
        text: error.message || "Upload failed. Please try again."
      });
    } finally {
      setUploading(false);
    }
  };

  // ---------------- VIEW FILE ----------------

  const handleView = async (key) => {
    // Open a blank tab immediately to avoid popup blocking.
    const newTab = window.open("about:blank", "_blank");

    try {
      const response = await fetch(
        `${API}/api/files/view?key=${encodeURIComponent(key)}`
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          result.message || "Unable to generate file URL."
        );
      }

      if (!result.url) {
        throw new Error("The server did not return a file URL.");
      }

      if (newTab) {
        newTab.location.href = result.url;
      } else {
        window.location.href = result.url;
      }

    } catch (error) {
      newTab?.close();

      setMessage({
        type: "error",
        text: error.message || "Unable to open this file."
      });
    }
  };

  // ---------------- FILE UTILITIES ----------------

  const formatSize = (bytes = 0) => {
    const size = Number(bytes);

    if (!Number.isFinite(size) || size < 0) return "—";
    if (size === 0) return "0 B";

    const units = ["B", "KB", "MB", "GB", "TB"];
    const index = Math.min(
      Math.floor(Math.log(size) / Math.log(1024)),
      units.length - 1
    );

    return `${(size / Math.pow(1024, index)).toFixed(2)} ${units[index]}`;
  };

  const totalStorage = files.reduce(
    (total, file) => total + (Number(file.size) || 0),
    0
  );

  const getStatusValue = (status) =>
    String(status || "").toUpperCase();

  const replicatedCount = files.filter(
    (file) => getStatusValue(file.replicationStatus) === "COMPLETED"
  ).length;

  const pendingCount = files.filter(
    (file) => getStatusValue(file.replicationStatus) === "PENDING"
  ).length;

  const failedCount = files.filter(
    (file) => getStatusValue(file.replicationStatus) === "FAILED"
  ).length;

  const filteredFiles = useMemo(() => {
    return files.filter((file) =>
      String(file.key || "")
        .toLowerCase()
        .includes(search.toLowerCase())
    );
  }, [files, search]);

  const getFileName = (key) => {
    return String(key || "").split("/").pop() || "Unnamed file";
  };

  // ---------------- REPLICATION STATUS ----------------

  const getStatus = (status) => {
    const value = getStatusValue(status);

    if (value === "COMPLETED") {
      return (
        <span className="status completed">
          <CheckCircle size={15} />
          Replicated
        </span>
      );
    }

    if (value === "PENDING") {
      return (
        <span className="status pending">
          <Clock size={15} />
          Pending
        </span>
      );
    }

    if (value === "FAILED") {
      return (
        <span className="status failed">
          <AlertCircle size={15} />
          Failed
        </span>
      );
    }

    return (
      <span className="status unknown">
        <Activity size={15} />
        Checking
      </span>
    );
  };

  // ---------------- UI ----------------

  return (
    <div className="app">

      {/* BACKGROUND EFFECTS */}

      <div className="background-effects">
        <div className="glow glow-one"></div>
        <div className="glow glow-two"></div>
      </div>


      {/* HEADER */}

      <header className="header">

        <div className="brand">

          <div className="brand-icon">
            <Cloud size={26} />
          </div>

          <div>
            <h2>Cloud<span>Vault</span></h2>
            <p>Cloud Storage Management</p>
          </div>

        </div>


        <div className="header-right">

          <div className="connection">
            <span className="online-dot"></span>
            Cloud Storage
          </div>

          <div className="region">
            <span>🇮🇳 Mumbai</span>
            <ArrowUpRight size={15} />
            <span>🇺🇸 US East</span>
          </div>

        </div>

      </header>


      {/* MAIN */}

      <main className="container">


        {/* WELCOME */}

        <section className="welcome">

          <div>

            <div className="eyebrow">
              <span className="online-dot"></span>
              AWS CLOUD STORAGE DASHBOARD
            </div>

            <h1>
              Your files.
              <span> Your cloud.</span>
            </h1>

            <p>
              Securely store, manage and monitor your files
              with Amazon S3 Cross-Region Replication.
            </p>

          </div>


          <button
            className="refresh"
            onClick={fetchFiles}
            disabled={loading}
          >
            <RefreshCw
              size={17}
              className={loading ? "spin" : ""}
            />
            {loading ? "Refreshing..." : "Refresh"}
          </button>

        </section>


        {/* STATISTICS */}

        <section className="stats-grid">


          <div className="stat-card">

            <div className="stat-icon purple">
              <Files size={22} />
            </div>

            <div>
              <p>Total Files</p>
              <h2>{files.length}</h2>
              <span>Stored in source region</span>
            </div>

          </div>


          <div className="stat-card">

            <div className="stat-icon blue">
              <HardDrive size={22} />
            </div>

            <div>
              <p>Storage Used</p>
              <h2>{formatSize(totalStorage)}</h2>
              <span>Total file size</span>
            </div>

          </div>


          <div className="stat-card">

            <div className="stat-icon green">
              <CheckCircle size={22} />
            </div>

            <div>
              <p>Replicated</p>
              <h2>{replicatedCount}</h2>
              <span>Replication completed</span>
            </div>

          </div>


          <div className="stat-card">

            <div className="stat-icon orange">
              <Clock size={22} />
            </div>

            <div>
              <p>Pending / Failed</p>
              <h2>{pendingCount + failedCount}</h2>
              <span>
                {pendingCount} pending · {failedCount} failed
              </span>
            </div>

          </div>


        </section>


        {/* REGION FLOW */}

        <section className="region-card">

          <div className="region-title">
            <Database size={20} />
            <h3>Replication Architecture</h3>
          </div>

          <div className="region-flow">

            <div className="region-node">

              <div className="region-icon">
                <Cloud size={25} />
              </div>

              <div>
                <span>Source Region</span>
                <h3>Asia Pacific (Mumbai)</h3>
                <small>Amazon S3 Bucket</small>
              </div>

            </div>


            <div className="flow-line">
              <div className="flow-dot"></div>
              <ArrowUpRight size={18} />
            </div>


            <div className="region-node">

              <div className="region-icon destination">
                <Cloud size={25} />
              </div>

              <div>
                <span>Destination Region</span>
                <h3>US East</h3>
                <small>Replica S3 Bucket</small>
              </div>

            </div>

          </div>

          <p className="architecture-note">
            Files uploaded to the source bucket are replicated
            according to your AWS S3 replication configuration.
          </p>

        </section>


        {/* UPLOAD */}

        <section className="upload-card">

          <div className="upload-heading">

            <div>
              <div className="section-label">FILE MANAGEMENT</div>
              <h2>Upload your files</h2>
              <p>
                Add files to your Amazon S3 source bucket.
              </p>
            </div>

            <div className="upload-heading-icon">
              <CloudUpload size={27} />
            </div>

          </div>


          <div
            className={`drop-zone ${dragActive ? "drag-active" : ""}`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >

            <div className="drop-icon">
              <Upload size={30} />
            </div>

            <h3>Drag and drop your file here</h3>

            <p>or choose a file from your computer</p>

            <button
              className="browse-button"
              onClick={() => fileInputRef.current?.click()}
              type="button"
            >
              Browse Files
            </button>

            <input
              ref={fileInputRef}
              id="fileInput"
              type="file"
              onChange={handleFileChange}
              hidden
            />

          </div>


          {selectedFile && (

            <div className="selected-file">

              <div className="selected-file-icon">
                <FileText size={22} />
              </div>

              <div className="selected-file-info">
                <strong>{selectedFile.name}</strong>
                <span>{formatSize(selectedFile.size)}</span>
              </div>

              <button
                className="remove-file"
                onClick={clearSelectedFile}
                disabled={uploading}
                aria-label="Remove selected file"
              >
                <X size={18} />
              </button>

            </div>

          )}


          <button
            className="upload-button"
            onClick={handleUpload}
            disabled={uploading || !selectedFile}
          >

            {uploading ? (
              <>
                <RefreshCw size={18} className="spin" />
                Uploading to S3...
              </>
            ) : (
              <>
                <Upload size={18} />
                Upload File
              </>
            )}

          </button>

        </section>


        {/* NOTIFICATION */}

        {message && (

          <div className={`message ${message.type}`}>

            {message.type === "success" ? (
              <CheckCircle size={19} />
            ) : (
              <AlertCircle size={19} />
            )}

            <span>{message.text}</span>

            <button
              onClick={() => setMessage(null)}
              aria-label="Dismiss message"
            >
              <X size={17} />
            </button>

          </div>

        )}


        {/* FILE TABLE */}

        <section className="files-section">


          <div className="files-heading">

            <div>
              <div className="section-label">YOUR STORAGE</div>
              <h2>Stored Files</h2>
              <p>
                Manage and view files in your source bucket.
              </p>
            </div>


            <div className="search-box">

              <Search size={18} />

              <input
                type="text"
                placeholder="Search files..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />

              {search && (
                <button onClick={() => setSearch("")}>
                  <X size={15} />
                </button>
              )}

            </div>

          </div>


          <div className="table-wrapper">

            <table>

              <thead>
                <tr>
                  <th>FILE NAME</th>
                  <th>SIZE</th>
                  <th>REPLICATION STATUS</th>
                  <th>ACTION</th>
                </tr>
              </thead>


              <tbody>

                {loading && files.length === 0 ? (

                  <tr>
                    <td colSpan="4" className="table-state">
                      <RefreshCw size={22} className="spin" />
                      <p>Loading your files...</p>
                    </td>
                  </tr>

                ) : filteredFiles.length === 0 ? (

                  <tr>
                    <td colSpan="4" className="table-state">

                      <FileText size={35} />

                      <h3>
                        {search
                          ? "No matching files found"
                          : "No files uploaded yet"}
                      </h3>

                      <p>
                        {search
                          ? "Try another file name."
                          : "Upload your first file to get started."}
                      </p>

                    </td>
                  </tr>

                ) : (

                  filteredFiles.map((file) => (

                    <tr key={file.key}>

                      <td>

                        <div className="file-name">

                          <div className="file-icon">
                            <FileText size={19} />
                          </div>

                          <div>
                            <strong>
                              {getFileName(file.key)}
                            </strong>

                            <small>{file.key}</small>
                          </div>

                        </div>

                      </td>


                      <td className="file-size">
                        {formatSize(file.size)}
                      </td>


                      <td>
                        {getStatus(file.replicationStatus)}
                      </td>


                      <td>

                        <button
                          className="view-button"
                          onClick={() => handleView(file.key)}
                        >
                          <Eye size={16} />
                          View
                        </button>

                      </td>

                    </tr>

                  ))

                )}

              </tbody>

            </table>

          </div>


          <div className="table-footer">
            Showing {filteredFiles.length} of {files.length} files
          </div>

        </section>


        {/* SECURITY INFORMATION */}

        <section className="security-banner">

          <div className="security-icon">
            <ShieldCheck size={25} />
          </div>

          <div>
            <h3>Cloud-powered file management</h3>
            <p>
              Your application uses Amazon S3 and temporary
              file-access URLs generated by your backend.
            </p>
          </div>

        </section>


        {/* FOOTER */}

        <footer className="footer">

          <div className="footer-brand">
            <Cloud size={20} />
            <strong>CloudVault</strong>
          </div>

          <p>
            Powered by Amazon S3 Cross-Region Replication
          </p>

          <span>Built with React & AWS</span>

        </footer>


      </main>

    </div>
  );
}

export default App;

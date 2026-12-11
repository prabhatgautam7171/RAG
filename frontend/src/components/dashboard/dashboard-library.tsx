
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  deleteDocument,
  fetchDocuments,
  uploadDocument,
  type DocumentItem,
} from "@/lib/document-api";

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(date: string): string {
  return new Date(date).toLocaleDateString();
}

export default function DocumentLibrary() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadDocuments = useCallback(async () => {
    try {
      setError("");
      const data = await fetchDocuments();
      setDocuments(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load documents."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDocuments();
  }, [loadDocuments]);

  async function handleUpload(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];

    if (!file) return;

    setError("");
    setSuccess("");

    if (file.type !== "application/pdf") {
      setError("Only PDF files are supported.");
      event.target.value = "";
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      setError("File size cannot exceed 15 MB.");
      event.target.value = "";
      return;
    }

    setUploading(true);

    try {
      const result = await uploadDocument(file);

      setSuccess(
        `${result.document.filename} uploaded successfully.`
      );

      await loadDocuments();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Upload failed."
      );
    } finally {
      setUploading(false);

      // Allow uploading the same file again.
      event.target.value = "";
    }
  }

  async function handleDelete(document: DocumentItem) {
    const confirmed = window.confirm(
      `Delete "${document.filename}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");
    setDeletingId(document.id);

    try {
      await deleteDocument(document.id);

      setDocuments((current) =>
        current.filter((item) => item.id !== document.id)
      );

      setSuccess(`${document.filename} deleted.`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete document."
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (


    <section className="mt-10 space-y-8 text-slate-200">

      {/* SECTION INTRO */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>


          <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Turn documents into
            <span className="text-blue-400"> intelligence.</span>
          </h2>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
            Feed ViralLens with your knowledge. Documents are extracted,
            segmented and transformed into vector embeddings for semantic retrieval.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start rounded-lg border border-white/[0.08] bg-[#111620] px-4 py-2.5 sm:self-auto">
          <div className="h-2 w-2 rounded-full bg-blue-400" />
          <span className="font-mono text-xs text-slate-300">
            {documents.length.toString().padStart(2, "0")} SOURCES INDEXED
          </span>
        </div>
      </div>

      {/* INGESTION PRESENTATION */}
      <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0d121c]">

        {/* Background decoration */}
        <div className="pointer-events-none absolute -right-20 -top-32 h-80 w-80 rounded-full bg-blue-500/[0.07] blur-[100px]" />
        <div className="pointer-events-none absolute bottom-0 left-1/3 h-40 w-80 bg-violet-500/[0.04] blur-[90px]" />

        <div className="relative grid lg:grid-cols-[1fr_0.95fr]">

          {/* LEFT: EXPLANATION */}
          <div className="flex flex-col justify-between border-b border-white/[0.07] p-6 sm:p-9 lg:border-b-0 lg:border-r">
            <div>
              <div className="mb-6 inline-flex items-center gap-2 rounded-md border border-blue-400/20 bg-blue-400/[0.07] px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-blue-300">
                <span className="h-1.5 w-1.5 rounded-full bg-blue-400" />
                How ingestion works
              </div>

              <h3 className="max-w-md text-2xl font-semibold leading-tight tracking-tight text-white sm:text-3xl">
                Your files become
                <br />
                <span className="text-slate-500">searchable knowledge.</span>
              </h3>

              <p className="mt-4 max-w-md text-sm leading-7 text-slate-400">
                Traditional AI relies on what a model already knows.
                Retrieval-Augmented Generation gives it access to your own
                documents at query time.
              </p>
            </div>

            {/* PIPELINE */}
            <div className="mt-10">
              <div className="mb-4 flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-500">
                  Ingestion pipeline
                </span>
                <span className="font-mono text-[10px] text-slate-600">
                  INPUT → INDEX
                </span>
              </div>

              <div className="grid grid-cols-4 gap-2">
                {[
                  { n: "01", name: "Extract", desc: "PDF text" },
                  { n: "02", name: "Chunk", desc: "Passages" },
                  { n: "03", name: "Embed", desc: "Vectors" },
                  { n: "04", name: "Index", desc: "Storage" },
                ].map((step, index) => (
                  <div key={step.n} className="relative min-w-0">
                    <div className="mb-3 flex items-center gap-1.5">
                      <span className="flex h-6 w-6 items-center justify-center rounded-md border border-blue-400/20 bg-blue-400/[0.08] font-mono text-[9px] text-blue-300">
                        {step.n}
                      </span>
                      {index !== 3 && (
                        <div className="h-px flex-1 bg-gradient-to-r from-blue-400/30 to-white/[0.04]" />
                      )}
                    </div>
                    <p className="truncate text-xs font-semibold text-slate-200">
                      {step.name}
                    </p>
                    <p className="mt-1 truncate font-mono text-[9px] text-slate-500">
                      {step.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT: UPLOAD INTERFACE */}
          <div className="flex flex-col justify-center p-6 sm:p-9">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-slate-500">
                  Input interface
                </p>
                <h3 className="mt-1 text-base font-semibold text-white">
                  Initialize ingestion
                </h3>
              </div>

              <span className="rounded-md border border-emerald-400/20 bg-emerald-400/[0.07] px-2.5 py-1 font-mono text-[9px] text-emerald-400">
                PDF / SUPPORTED
              </span>
            </div>

            <div className="group relative flex min-h-[245px] flex-col items-center justify-center overflow-hidden rounded-xl border border-dashed border-blue-400/30 bg-blue-400/[0.025] px-5 py-8 text-center transition duration-300 hover:border-blue-400/60 hover:bg-blue-400/[0.05]">

              <div className="pointer-events-none absolute inset-0 opacity-[0.12]"
                style={{
                  backgroundImage:
                    "linear-gradient(rgba(96,165,250,0.15) 1px, transparent 1px), linear-gradient(90deg, rgba(96,165,250,0.15) 1px, transparent 1px)",
                  backgroundSize: "24px 24px",
                }}
              />

              <div className="relative mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-blue-400/20 bg-[#172337] text-blue-300 shadow-[0_0_35px_rgba(59,130,246,0.08)] transition group-hover:scale-105">
                <svg
                  className="h-8 w-8"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10z" />
                  <path d="M13 3v7h7M12 17v-6m-3 3 3-3 3 3" />
                </svg>
              </div>

              <h4 className="relative text-sm font-semibold text-white">
                Inject a knowledge source
              </h4>

              <p className="relative mt-2 max-w-xs text-xs leading-5 text-slate-500">
                Select a PDF document to begin extraction, chunking
                and vectorization.
              </p>

              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf,.pdf"
                onChange={handleUpload}
                className="hidden"
                disabled={uploading}
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="relative mt-6 inline-flex items-center gap-2 rounded-lg border border-blue-400/30 bg-blue-500 px-5 py-3 font-mono text-xs font-semibold text-white shadow-[0_0_20px_rgba(59,130,246,0.12)] transition hover:bg-blue-400 hover:shadow-[0_0_25px_rgba(59,130,246,0.2)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {uploading ? (
                  <>
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    PROCESSING...
                  </>
                ) : (
                  <>
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <path d="M12 16V4m0 0L7 9m5-5 5 5M4 16v4h16v-4" />
                    </svg>
                    SELECT PDF SOURCE
                  </>
                )}
              </button>

              <p className="relative mt-4 font-mono text-[9px] text-slate-600">
                PDF ONLY <span className="mx-1">/</span> MAX 15 MB
              </p>
            </div>

            <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-white/[0.06] bg-white/[0.02] p-3">
              <svg className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 11v5m0-8h.01" />
              </svg>
              <p className="text-[11px] leading-5 text-slate-500">
                Your source files are private to your workspace.
                Extracted content is used to build your searchable knowledge base.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* FEEDBACK */}
      {error && (
        <div role="alert" className="flex items-start gap-3 rounded-xl border border-red-400/20 bg-red-400/[0.06] p-4 text-sm text-red-300">
          <span className="font-mono text-xs">ERR</span>
          {error}
        </div>
      )}

      {success && (
        <div role="status" className="flex items-start gap-3 rounded-xl border border-emerald-400/20 bg-emerald-400/[0.06] p-4 text-sm text-emerald-300">
          <span className="font-mono text-xs">OK</span>
          {success}
        </div>
      )}

      {/* DOCUMENT REGISTRY */}
      <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0d1017]">

        <div className="flex flex-col justify-between gap-3 border-b border-white/[0.07] px-5 py-5 sm:flex-row sm:items-center sm:px-6">
          <div>
         
            <h3 className="text-sm font-semibold text-white">
              Source registry
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Manage the documents available to your retrieval engine.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start rounded-md border border-white/[0.07] bg-white/[0.025] px-3 py-2 font-mono text-[10px] text-slate-400">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-400" />
            {documents.length.toString().padStart(2, "0")} RECORDS
          </div>
        </div>

        {loading ? (
          <div className="space-y-4 p-6">
            {[1, 2, 3].map((item) => (
              <div key={item} className="flex animate-pulse items-center gap-4">
                <div className="h-11 w-11 rounded-lg bg-white/[0.05]" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-40 rounded bg-white/[0.06]" />
                  <div className="h-2.5 w-28 rounded bg-white/[0.04]" />
                </div>
              </div>
            ))}
          </div>
        ) : documents.length === 0 ? (
          <div className="flex flex-col items-center px-5 py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-white/[0.07] bg-white/[0.025] font-mono text-xl text-slate-500">
              {"</>"}
            </div>
            <h3 className="mt-5 text-sm font-semibold text-white">
              No knowledge sources found
            </h3>
            <p className="mt-2 max-w-sm text-xs leading-6 text-slate-500">
              Your retrieval index is empty. Add a PDF source above
              to begin building your private knowledge base.
            </p>
            <p className="mt-4 font-mono text-[10px] text-slate-600">
              STATUS: WAITING_FOR_INPUT
            </p>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.055]">
            {documents.map((document, index) => (
              <div
                key={document.id}
                className="group flex flex-col justify-between gap-4 px-5 py-5 transition hover:bg-white/[0.025] sm:flex-row sm:items-center sm:px-6"
              >
                <div className="flex min-w-0 items-center gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-red-400/15 bg-red-400/[0.06] font-mono text-[10px] font-bold text-red-300">
                    PDF
                  </div>

                  <div className="min-w-0">
                    <h4
                      className="truncate text-sm font-medium text-slate-200"
                      title={document.filename}
                    >
                      {document.filename}
                    </h4>

                    <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[9px] text-slate-600">
                      <span>#{String(index + 1).padStart(3, "0")}</span>
                      <span>/</span>
                      <span>{formatFileSize(document.sizeBytes)}</span>
                      <span>/</span>
                      <span>{formatDate(document.createdAt)}</span>
                      <span>/</span>
                      <span>VERSION {document.currentVersion}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <span
                    className={`inline-flex items-center gap-2 rounded-md border px-2.5 py-1.5 font-mono text-[9px] ${document.status === "READY"
                        ? "border-emerald-400/20 bg-emerald-400/[0.06] text-emerald-400"
                        : document.status === "FAILED"
                          ? "border-red-400/20 bg-red-400/[0.06] text-red-400"
                          : document.status === "DELETING"
                            ? "border-white/[0.08] bg-white/[0.04] text-slate-400"
                            : "border-amber-400/20 bg-amber-400/[0.06] text-amber-400"
                      }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${document.status === "READY"
                          ? "bg-emerald-400"
                          : document.status === "FAILED"
                            ? "bg-red-400"
                            : document.status === "DELETING"
                              ? "bg-slate-500"
                              : "bg-amber-400"
                        }`}
                    />
                    {document.status}
                  </span>

                  <button
                    type="button"
                    onClick={() => handleDelete(document)}
                    disabled={
                      deletingId === document.id ||
                      document.status === "DELETING"
                    }
                    aria-label={`Delete ${document.filename}`}
                    className="rounded-md border border-transparent px-3 py-2 font-mono text-[10px] text-slate-500 transition hover:border-red-400/20 hover:bg-red-400/[0.06] hover:text-red-400 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {deletingId === document.id ? "REMOVING..." : "REMOVE"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* FOOTER */}
      <div className="flex flex-col justify-between gap-2 border-t border-white/[0.06] pt-5 sm:flex-row sm:items-center">
        <p className="font-mono text-[9px] uppercase tracking-wider text-slate-600">
          ViralLens / Retrieval intelligence
        </p>
        <p className="font-mono text-[9px] text-slate-600">
          PRIVATE KNOWLEDGE ENVIRONMENT
        </p>
      </div>
    </section>


  );
}

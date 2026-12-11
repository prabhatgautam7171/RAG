
import { apiRequest } from "@/lib/api";

export interface DocumentItem {
  id: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  status: "UPLOADING" | "PROCESSING" | "READY" | "FAILED" | "DELETING";
  currentVersion: number;
  createdAt: string;
  _count?: {
    versions?: number;
  };
}

interface DocumentListResponse {
  success: boolean;
  documents: DocumentItem[];
}

interface UploadResponse {
  success: boolean;
  message: string;
  document: DocumentItem;
  pagesExtracted: number;
  chunksCreated: number;
}

export async function fetchDocuments(): Promise<DocumentItem[]> {
  const response = await apiRequest<DocumentListResponse>(
    "/document"
  );

  return response.documents;
}

export async function uploadDocument(
  file: File
): Promise<UploadResponse> {
  const formData = new FormData();
  formData.append("file", file);

  return apiRequest<UploadResponse>("/document/upload", {
    method: "POST",
    body: formData,
  });
}

export async function deleteDocument(
  documentId: string
): Promise<void> {
  await apiRequest(`/document/${documentId}`, {
    method: "DELETE",
  });
}

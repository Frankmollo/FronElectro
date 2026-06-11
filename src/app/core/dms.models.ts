export type DocumentStatus = 'PENDING' | 'AVAILABLE' | 'ARCHIVED' | 'EXPIRED';

export type AuditAction =
  | 'UPLOAD_REQUEST'
  | 'UPLOAD_CONFIRMED'
  | 'DOWNLOAD'
  | 'VIEW'
  | 'EDIT'
  | 'DELETE';

export interface DocumentResponse {
  id: string;
  fileName: string;
  meterId: string | null;
  tecnicoAsignado: string | null;
  status: DocumentStatus;
  contentType: string;
  sizeBytes: number;
  uploadedBy: string;
  uploadedAt: string;
  blockchainTxHash?: string;
}

export interface PresignedUrlResponse {
  url: string;
  s3Key: string;
  documentId: string;
}

export interface UploadLinkOptions {
  meterId?: string | null;
  tecnicoAsignado?: string | null;
}

export interface UploadRequest {
  fileName: string;
  s3Key: string;
  meterId?: string | null;
  contentType: string;
  sizeBytes: number;
}

export interface UpdateDocumentRequest {
  fileName?: string;
  meterId?: string | null;
  tecnicoAsignado?: string | null;
  status?: DocumentStatus;
}

export interface AuditLog {
  id: string;
  documentId: string;
  action: AuditAction;
  performedBy: string;
  timestamp: string;
  ipAddress: string;
}

export interface SpringPage<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
  first: boolean;
  last: boolean;
}

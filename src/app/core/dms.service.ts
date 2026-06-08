import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, switchMap } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  AuditLog,
  DocumentResponse,
  DocumentStatus,
  PresignedUrlResponse,
  SpringPage,
  UpdateDocumentRequest,
  UploadLinkOptions,
  UploadRequest,
} from './dms.models';

@Injectable({ providedIn: 'root' })
export class DmsService {
  private readonly base = environment.dmsApiBase;

  constructor(private http: HttpClient) {}

  listDocuments(
    page = 0,
    size = 20,
    meterId?: string | null,
    status: DocumentStatus = 'AVAILABLE',
    tecnicoAsignado?: string | null
  ): Observable<SpringPage<DocumentResponse>> {
    let params = new HttpParams()
      .set('page', page)
      .set('size', size)
      .set('sort', 'uploadedAt,desc')
      .set('status', status);

    if (meterId) {
      params = params.set('meterId', meterId);
    }
    if (tecnicoAsignado) {
      params = params.set('tecnicoAsignado', tecnicoAsignado);
    }

    return this.http.get<SpringPage<DocumentResponse>>(`${this.base}/documents`, { params });
  }

  getDocument(id: string): Observable<DocumentResponse> {
    return this.http.get<DocumentResponse>(`${this.base}/documents/${id}`);
  }

  getDownloadUrl(id: string): Observable<PresignedUrlResponse> {
    return this.http.get<PresignedUrlResponse>(`${this.base}/documents/${id}/download-url`);
  }

  updateDocument(id: string, body: UpdateDocumentRequest): Observable<DocumentResponse> {
    return this.http.patch<DocumentResponse>(`${this.base}/documents/${id}`, body);
  }

  deleteDocument(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/documents/${id}`);
  }

  getUploadUrl(
    fileName: string,
    contentType: string,
    link?: UploadLinkOptions | null
  ): Observable<PresignedUrlResponse> {
    let params = new HttpParams()
      .set('fileName', fileName)
      .set('contentType', contentType);

    if (link?.meterId) {
      params = params.set('meterId', link.meterId);
    }
    if (link?.tecnicoAsignado) {
      params = params.set('tecnicoAsignado', link.tecnicoAsignado);
    }

    return this.http.get<PresignedUrlResponse>(`${this.base}/documents/upload-url`, { params });
  }

  confirmUpload(body: UploadRequest): Observable<DocumentResponse> {
    return this.http.post<DocumentResponse>(`${this.base}/documents/confirm-upload`, body);
  }

  getAuditLogs(documentId: string, page = 0, size = 50): Observable<SpringPage<AuditLog>> {
    const params = new HttpParams()
      .set('page', page)
      .set('size', size)
      .set('sort', 'timestamp,desc');

    return this.http.get<SpringPage<AuditLog>>(
      `${this.base}/audit/documents/${documentId}`,
      { params }
    );
  }

  /** CU-18: upload-url → PUT S3 → confirm-upload */
  uploadFile(file: File, link?: UploadLinkOptions | null): Observable<DocumentResponse> {
    return this.getUploadUrl(file.name, file.type || 'application/octet-stream', link).pipe(
      switchMap((presigned) => {
        const uploadUrl = this.rewriteS3UrlForDev(presigned.url);
        return this.http
          .put(uploadUrl, file, {
            headers: { 'Content-Type': file.type || 'application/octet-stream' },
          })
          .pipe(
            switchMap(() =>
              this.confirmUpload({
                fileName: file.name,
                s3Key: presigned.s3Key,
                meterId: link?.meterId || null,
                contentType: file.type || 'application/octet-stream',
                sizeBytes: file.size,
              })
            )
          );
      })
    );
  }

  /**
   * LocalStack dev: URLs path-style (http://localhost:4566/bucket/key) van directo al
   * navegador; el bucket tiene CORS para :4200. Solo reescribimos virtual-host
   * (*.localhost:4566) al proxy /localstack por si el backend las generara.
   */
  private rewriteS3UrlForDev(url: string): string {
    if (environment.production) {
      return url;
    }
    try {
      const parsed = new URL(url);
      const port = parsed.port || (parsed.protocol === 'https:' ? '443' : '80');
      if (port !== '4566') {
        return url;
      }
      // path-style: usar URL directa (CORS en bucket LocalStack)
      if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') {
        return url;
      }
      // virtual-host: http://lostres-dms-bucket.localhost:4566/key → proxy Angular
      if (parsed.hostname.endsWith('.localhost')) {
        const bucket = parsed.hostname.replace('.localhost', '');
        return `/localstack/${bucket}${parsed.pathname}${parsed.search}`;
      }
    } catch {
      return url;
    }
    return url;
  }

  openDownload(id: string): Observable<PresignedUrlResponse> {
    return this.getDownloadUrl(id);
  }

  /** CU-16: abre URL pre-firmada en nueva pestaña */
  openDownloadInNewTab(id: string): Observable<PresignedUrlResponse> {
    return new Observable((subscriber) => {
      this.getDownloadUrl(id).subscribe({
        next: (res) => {
          window.open(res.url, '_blank', 'noopener');
          subscriber.next(res);
          subscriber.complete();
        },
        error: (err) => subscriber.error(err),
      });
    });
  }
}

import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DmsService } from '../../core/dms.service';
import { AuditAction, AuditLog, DocumentResponse, DocumentStatus, PresignedUrlResponse, UpdateDocumentRequest } from '../../core/dms.models';

const AUDIT_LABELS: Record<AuditAction, string> = {
  UPLOAD_REQUEST: 'Solicitud de subida',
  UPLOAD_CONFIRMED: 'Subida confirmada',
  DOWNLOAD: 'Descarga',
  VIEW: 'Consulta ',
  EDIT: 'Edición metadatos ',
  DELETE: 'Eliminación',
};

@Component({
  selector: 'app-documento-detalle',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div style="margin-bottom:16px">
      <a routerLink="/dashboard/documentos" class="btn btn-ghost btn-sm">← VOLVER AL LISTADO</a>
    </div>

    <div *ngIf="loading" class="loading-overlay"><div class="spinner"></div> CARGANDO...</div>
    <div *ngIf="error" class="alert alert-danger">{{ error }}</div>
    <div *ngIf="infoMsg" class="alert alert-success">{{ infoMsg }}</div>

    <ng-container *ngIf="!loading && doc">
      <div class="page-header" style="margin-bottom:20px">
        <div>
          <h1 style="font-size:22px;margin-bottom:4px">{{ doc.fileName }}</h1>
          
          <div *ngIf="doc.blockchainTxHash" style="margin: 8px 0; padding: 8px 12px; background: #e8f5e9; border: 1px solid #4caf50; border-radius: 4px; color: #2e7d32; display: inline-block;">
            <i class="fa-solid fa-shield-halved"></i> <strong> Evidencia protegida por Blockchain</strong>
            <div style="font-size: 10px; font-family: monospace; margin-top: 4px; color: #1b5e20;">TxHash: {{ doc.blockchainTxHash }}</div>
          </div>

          <div style="font-family:var(--font-mono);font-size:11px;color:var(--text-muted)">
            ID {{ doc.id }} — {{ doc.uploadedAt | date:'dd/MM/yyyy HH:mm' }}
          </div>
        </div>
        <button class="btn btn-danger" (click)="confirmDelete = true">ELIMINAR</button>
      </div>

      <div class="grid grid-responsive-2" style="gap:16px;align-items:start;margin-bottom:16px">
        <!-- CU-15 Metadatos -->
        <div class="card">
          <div class="card__header"><i class="fa-solid fa-file-lines"></i> METADATOS </div>
          <div class="card__body">
            <div class="grid grid-2" style="gap:12px">
              <div class="form-group">
                <label>Estado</label>
                <div class="info-val"><span [class]="statusClass(doc.status)">{{ statusLabel(doc.status) }}</span></div>
              </div>
              <div class="form-group">
                <label>Medidor / N° cuenta</label>
                <div class="info-val mono">{{ doc.meterId || '—' }}</div>
              </div>
              <div class="form-group">
                <label>Técnico asignado</label>
                <div class="info-val">{{ doc.tecnicoAsignado || '—' }}</div>
              </div>
              <div class="form-group">
                <label>Tipo MIME</label>
                <div class="info-val">{{ doc.contentType }}</div>
              </div>
              <div class="form-group">
                <label>Tamaño</label>
                <div class="info-val">{{ formatSize(doc.sizeBytes) }}</div>
              </div>
              <div class="form-group">
                <label>Subido por</label>
                <div class="info-val">{{ doc.uploadedBy }}</div>
              </div>
            </div>
          </div>
        </div>

        <!-- CU-16 URL temporal -->
        <div class="card">
          <div class="card__header"><i class="fa-solid fa-link"></i> URL DE DESCARGA TEMPORAL </div>
          <div class="card__body">
            <p style="font-size:11px;color:var(--text-muted);margin-bottom:12px;line-height:1.5">
              Genera una URL pre-firmada de S3 válida por tiempo limitado. La acción queda registrada en auditoría.
            </p>
            <button class="btn btn-primary" style="width:100%"
                    [disabled]="doc.status !== 'AVAILABLE' || generandoUrl"
                    (click)="generarUrlDescarga()">
              <span *ngIf="!generandoUrl"><i class="fa-solid fa-download"></i> GENERAR URL DE DESCARGA</span>
              <span *ngIf="generandoUrl"><i class="fa-solid fa-circle-notch fa-spin"></i> GENERANDO...</span>
            </button>

            <div *ngIf="downloadUrl" style="margin-top:14px;padding:12px;background:var(--bg-elevated);border-radius:4px;border:1px solid var(--border-subtle)">
              <div style="font-size:10px;color:var(--text-muted);font-family:var(--font-mono);margin-bottom:6px">URL PRE-FIRMADA S3</div>
              <div style="font-size:10px;font-family:var(--font-mono);word-break:break-all;color:var(--accent);margin-bottom:10px">{{ downloadUrl.url }}</div>
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <button class="btn btn-secondary btn-sm" (click)="abrirUrl()">
                  <i class="fa-solid fa-external-link-alt"></i> ABRIR
                </button>
                <button class="btn btn-ghost btn-sm" (click)="copiarUrl()">
                  <i class="fa-solid fa-copy"></i> COPIAR URL
                </button>
              </div>
              <div style="font-size:10px;color:var(--text-muted);margin-top:8px;font-family:var(--font-mono)">
                s3Key: {{ downloadUrl.s3Key }}
              </div>
            </div>
            <div *ngIf="urlError" class="alert alert-danger" style="margin-top:12px;margin-bottom:0">{{ urlError }}</div>
          </div>
        </div>
      </div>

      <div class="grid grid-responsive-2" style="gap:16px;align-items:start">
        <!-- CU-17 Edición -->
        <div class="card">
          <div class="card__header"><i class="fa-solid fa-pen-to-square"></i> EDITAR METADATOS </div>
          <div class="card__body">
            <div class="form-group">
              <label>Nombre de archivo</label>
              <input class="form-control" [(ngModel)]="editFileName" [disabled]="doc.status !== 'AVAILABLE'">
            </div>
            <div class="form-group">
              <label>Medidor / N° cuenta</label>
              <input class="form-control" [(ngModel)]="editMeterId" placeholder="NIC, medidor o N° cuenta (fraude)"
                     [disabled]="doc.status !== 'AVAILABLE'">
            </div>
            <div class="form-group">
              <label>Técnico asignado</label>
              <input class="form-control" [(ngModel)]="editTecnico" placeholder="Nombre del técnico (expedientes)"
                     [disabled]="doc.status !== 'AVAILABLE'">
            </div>
            <div class="form-group">
              <label>Cambiar estado</label>
              <select class="form-control" [(ngModel)]="editStatus" [disabled]="doc.status === 'PENDING'">
                <option *ngFor="let s of opcionesEstadoEdicion(doc.status)" [ngValue]="s.value">{{ s.label }}</option>
              </select>
              <p *ngIf="doc.status === 'PENDING'" style="font-size:10px;color:var(--text-muted);margin:6px 0 0">
                Confirme la subida antes de cambiar el estado.
              </p>
            </div>
            <button class="btn btn-secondary" style="width:100%"
                    [disabled]="guardandoEdicion || !hayCambios()"
                    (click)="guardarEdicion()">
              <span *ngIf="!guardandoEdicion">GUARDAR CAMBIOS</span>
              <span *ngIf="guardandoEdicion"><i class="fa-solid fa-circle-notch fa-spin"></i> GUARDANDO...</span>
            </button>
            <p style="font-size:10px;color:var(--text-muted);margin-top:10px;font-family:var(--font-mono)">
              Al guardar se registra acción EDIT en auditoría.
            </p>
          </div>
        </div>

        <!-- CU-17 Auditoría -->
        <div class="card" id="audit">
          <div class="card__header" style="display:flex;justify-content:space-between;align-items:center">
            <span><i class="fa-solid fa-clock-rotate-left"></i> AUDITORÍA DE ACCESOS </span>
            <button class="btn btn-ghost btn-sm" (click)="cargarAudit()">
              <i class="fa-solid fa-rotate"></i>
            </button>
          </div>
          <div class="card__body" style="max-height:360px;overflow-y:auto">
            <div *ngIf="loadingAudit" style="text-align:center;padding:16px;color:var(--text-muted)">
              <i class="fa-solid fa-circle-notch fa-spin"></i> Cargando auditoría...
            </div>
            <div *ngIf="!loadingAudit && !auditLogs.length" style="color:var(--text-muted);text-align:center;padding:16px">
              Sin registros de auditoría
            </div>
            <div *ngFor="let log of auditLogs" style="padding:10px 0;border-bottom:1px solid var(--border-subtle)">
              <div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start">
                <span [class]="auditBadgeClass(log.action)">{{ auditLabel(log.action) }}</span>
                <span style="font-size:10px;font-family:var(--font-mono);color:var(--text-muted);white-space:nowrap">
                  {{ log.timestamp | date:'dd/MM/yyyy HH:mm:ss' }}
                </span>
              </div>
              <div style="font-size:11px;margin-top:6px;color:var(--text-secondary)">
                <i class="fa-solid fa-user" style="font-size:9px"></i> {{ log.performedBy }}
                <span style="color:var(--text-muted)"> · IP {{ log.ipAddress }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </ng-container>

    <div class="modal-overlay" *ngIf="confirmDelete" (click)="confirmDelete = false">
      <div class="modal" (click)="$event.stopPropagation()">
        <div class="modal__header">ELIMINAR DOCUMENTO</div>
        <div class="modal__body">¿Confirma eliminar "{{ doc?.fileName }}"?</div>
        <div class="modal__footer">
          <button class="btn btn-ghost" (click)="confirmDelete = false">CANCELAR</button>
          <button class="btn btn-danger" (click)="eliminar()">ELIMINAR</button>
        </div>
      </div>
    </div>
  `,
})
export class DocumentoDetalleComponent implements OnInit {
  doc: DocumentResponse | null = null;
  auditLogs: AuditLog[] = [];
  loading = true;
  loadingAudit = false;
  generandoUrl = false;
  guardandoEdicion = false;
  error = '';
  infoMsg = '';
  urlError = '';
  confirmDelete = false;
  editFileName = '';
  editMeterId = '';
  editTecnico = '';
  editStatus: DocumentStatus = 'AVAILABLE';
  editOriginalFileName = '';
  editOriginalMeterId = '';
  editOriginalTecnico = '';
  editOriginalStatus: DocumentStatus = 'AVAILABLE';
  downloadUrl: PresignedUrlResponse | null = null;
  private docId = '';

  constructor(private route: ActivatedRoute, private dms: DmsService) {}

  ngOnInit() {
    this.route.paramMap.subscribe((params) => {
      this.docId = params.get('id') ?? '';
      if (this.docId) this.cargar();
    });
  }

  cargar() {
    this.loading = true;
    this.error = '';
    this.downloadUrl = null;
    this.dms.getDocument(this.docId).subscribe({
      next: (doc) => {
        this.doc = doc;
        this.editFileName = doc.fileName;
        this.editMeterId = doc.meterId ?? '';
        this.editTecnico = doc.tecnicoAsignado ?? '';
        this.editStatus = doc.status;
        this.editOriginalFileName = doc.fileName;
        this.editOriginalMeterId = doc.meterId ?? '';
        this.editOriginalTecnico = doc.tecnicoAsignado ?? '';
        this.editOriginalStatus = doc.status;
        this.loading = false;
        this.cargarAudit();
      },
      error: (err) => {
        this.error = err?.error?.message ?? 'Documento no encontrado.';
        this.loading = false;
      },
    });
  }

  cargarAudit() {
    this.loadingAudit = true;
    this.dms.getAuditLogs(this.docId).subscribe({
      next: (res) => {
        this.auditLogs = res.content;
        this.loadingAudit = false;
      },
      error: () => {
        this.loadingAudit = false;
      },
    });
  }

  generarUrlDescarga() {
    if (!this.doc) return;
    this.generandoUrl = true;
    this.urlError = '';
    this.infoMsg = '';
    this.dms.getDownloadUrl(this.doc.id).subscribe({
      next: (res) => {
        this.downloadUrl = res;
        this.generandoUrl = false;
        this.infoMsg = 'URL temporal generada. Acción DOWNLOAD registrada en auditoría.';
        this.cargarAudit();
      },
      error: (err) => {
        this.urlError = err?.error?.message ?? 'No se pudo generar la URL de descarga.';
        this.generandoUrl = false;
      },
    });
  }

  abrirUrl() {
    if (this.downloadUrl) {
      window.open(this.downloadUrl.url, '_blank', 'noopener');
    }
  }

  copiarUrl() {
    if (!this.downloadUrl) return;
    navigator.clipboard.writeText(this.downloadUrl.url).then(() => {
      this.infoMsg = 'URL copiada al portapapeles.';
    });
  }

  hayCambios(): boolean {
    return (
      this.editFileName.trim() !== this.editOriginalFileName ||
      this.editMeterId.trim() !== this.editOriginalMeterId ||
      this.editTecnico.trim() !== this.editOriginalTecnico ||
      this.editStatus !== this.editOriginalStatus
    );
  }

  guardarEdicion() {
    if (!this.doc || !this.hayCambios()) return;
    this.guardandoEdicion = true;
    this.error = '';
    this.infoMsg = '';
    const body: UpdateDocumentRequest = {};

    if (this.doc.status === 'AVAILABLE') {
      if (this.editFileName.trim() !== this.editOriginalFileName) {
        body.fileName = this.editFileName.trim();
      }
      if (this.editMeterId.trim() !== this.editOriginalMeterId) {
        body.meterId = this.editMeterId.trim() || null;
      }
      if (this.editTecnico.trim() !== this.editOriginalTecnico) {
        body.tecnicoAsignado = this.editTecnico.trim() || null;
      }
    }
    if (this.editStatus !== this.editOriginalStatus) {
      body.status = this.editStatus;
    }

    this.dms
      .updateDocument(this.doc.id, body)
      .subscribe({
        next: (updated) => {
          this.doc = updated;
          this.editFileName = updated.fileName;
          this.editMeterId = updated.meterId ?? '';
          this.editTecnico = updated.tecnicoAsignado ?? '';
          this.editStatus = updated.status;
          this.editOriginalFileName = updated.fileName;
          this.editOriginalMeterId = updated.meterId ?? '';
          this.editOriginalTecnico = updated.tecnicoAsignado ?? '';
          this.editOriginalStatus = updated.status;
          this.guardandoEdicion = false;
          this.infoMsg = 'Documento actualizado. Acción EDIT registrada en auditoría.';
          this.cargarAudit();
        },
        error: (err) => {
          this.error = err?.error?.message ?? 'Error al actualizar documento.';
          this.guardandoEdicion = false;
        },
      });
  }

  eliminar() {
    if (!this.doc) return;
    this.dms.deleteDocument(this.doc.id).subscribe({
      next: () => {
        this.confirmDelete = false;
        window.history.back();
      },
      error: (err) => {
        this.error = err?.error?.message ?? 'Error al eliminar.';
        this.confirmDelete = false;
      },
    });
  }

  auditLabel(action: AuditAction): string {
    return AUDIT_LABELS[action] ?? action;
  }

  auditBadgeClass(action: AuditAction): string {
    if (action === 'DOWNLOAD') return 'badge badge-success';
    if (action === 'EDIT') return 'badge badge-warning';
    if (action === 'DELETE') return 'badge badge-danger';
    if (action === 'VIEW') return 'badge badge-outline';
    return 'badge badge-outline';
  }

  formatSize(bytes: number): string {
    if (!bytes) return '—';
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
  }

  statusClass(status: DocumentStatus): string {
    const map: Record<DocumentStatus, string> = {
      AVAILABLE: 'badge badge-success',
      PENDING: 'badge badge-warning',
      ARCHIVED: 'badge badge-outline',
      EXPIRED: 'badge badge-danger',
    };
    return map[status] ?? 'badge badge-outline';
  }

  statusLabel(status: DocumentStatus): string {
    const map: Record<DocumentStatus, string> = {
      AVAILABLE: 'Disponible',
      PENDING: 'Pendiente',
      ARCHIVED: 'Archivado',
      EXPIRED: 'Expirado',
    };
    return map[status] ?? status;
  }

  opcionesEstadoEdicion(current: DocumentStatus): { value: DocumentStatus; label: string }[] {
    if (current === 'PENDING') {
      return [{ value: 'PENDING', label: 'Pendiente' }];
    }
    if (current === 'EXPIRED') {
      return [
        { value: 'EXPIRED', label: 'Expirado' },
        { value: 'AVAILABLE', label: 'Disponible' },
        { value: 'ARCHIVED', label: 'Archivado' },
      ];
    }
    return [
      { value: 'AVAILABLE', label: 'Disponible' },
      { value: 'ARCHIVED', label: 'Archivado' },
    ];
  }
}

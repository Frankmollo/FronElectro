import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DmsService } from '../../core/dms.service';
import { DocumentResponse, DocumentStatus, UpdateDocumentRequest } from '../../core/dms.models';

@Component({
  selector: 'app-documentos-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="page-header">
      <div>
        <h1>GESTIÓN <span>DOCUMENTAL</span></h1>
        
      </div>
      <a routerLink="/dashboard/documentos/subir" class="btn btn-primary">
        <i class="fa-solid fa-cloud-arrow-up"></i> SUBIR 
      </a>
    </div>

    <div class="card" style="margin-bottom:16px">
      <div class="card__body filters-row">
        <div class="form-group" style="margin:0;flex:1;min-width:140px">
          <label>Medidor / N° cuenta</label>
          <input class="form-control" [(ngModel)]="filtroMeterId" placeholder="Código medidor o N° cuenta"
                 (keyup.enter)="aplicarFiltros()">
        </div>
        <div class="form-group" style="margin:0;flex:1;min-width:140px">
          <label>Técnico</label>
          <input class="form-control" [(ngModel)]="filtroTecnico" placeholder="Nombre del técnico"
                 (keyup.enter)="aplicarFiltros()">
        </div>
        <div class="form-group" style="margin:0;flex:1;min-width:140px">
          <label>Estado</label>
          <select class="form-control" [(ngModel)]="filtroStatus">
            <option value="AVAILABLE">Disponible</option>
            <option value="PENDING">Pendiente</option>
            <option value="ARCHIVED">Archivado</option>
            <option value="EXPIRED">Expirado</option>
          </select>
        </div>
        <button class="btn btn-secondary" (click)="aplicarFiltros()">FILTRAR</button>
        <button class="btn btn-ghost" (click)="limpiarFiltros()">LIMPIAR</button>
      </div>
    </div>

    <div *ngIf="loading" class="loading-overlay"><div class="spinner"></div> CARGANDO DOCUMENTOS...</div>
    <div *ngIf="error" class="alert alert-danger">{{ error }}</div>
    <div *ngIf="infoMsg" class="alert alert-success">{{ infoMsg }}</div>

    <div class="card" *ngIf="!loading && !error">
      <div class="card__header">
        <i class="fa-solid fa-folder-open"></i>
        DOCUMENTOS ({{ totalElements }})
      </div>
      <div class="card__body" style="padding:0">
        <div class="table-scroll" *ngIf="documentos.length; else empty">
        <table class="data-table">
          <thead>
            <tr>
              <th>Archivo</th>
              <th>Medidor / Cuenta</th>
              <th>Técnico</th>
              <th>Tipo</th>
              <th>Tamaño</th>
              <th>Subido</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let doc of documentos">
              <td>
                <div style="font-weight:600;font-size:12px">
                  {{ doc.fileName }}
                  <i *ngIf="doc.blockchainTxHash" class="fa-solid fa-shield-halved" style="color:#4caf50; margin-left:4px;" title="Evidencia protegida por Blockchain"></i>
                </div>
                <div style="font-size:10px;color:var(--text-muted);font-family:var(--font-mono)">{{ doc.uploadedBy }}</div>
              </td>
              <td class="mono">{{ doc.meterId || '—' }}</td>
              <td style="font-size:12px">{{ doc.tecnicoAsignado || '—' }}</td>
              <td style="font-size:11px">{{ doc.contentType }}</td>
              <td class="mono">{{ formatSize(doc.sizeBytes) }}</td>
              <td style="font-size:11px">{{ doc.uploadedAt | date:'dd/MM/yyyy HH:mm' }}</td>
              <td><span [class]="statusClass(doc.status)">{{ statusLabel(doc.status) }}</span></td>
              <td class="doc-actions">
                <a [routerLink]="['/dashboard/documentos', doc.id]" class="btn btn-ghost btn-sm" title="CU-15">VER</a>
                <button class="btn btn-ghost btn-sm" *ngIf="doc.status === 'AVAILABLE'"
                        title="CU-16 — URL temporal S3"
                        [disabled]="descargandoId === doc.id"
                        (click)="descargarCu16(doc)">
                  <span *ngIf="descargandoId !== doc.id">Descargar</span>
                  <span *ngIf="descargandoId === doc.id">...</span>
                </button>
                <button class="btn btn-ghost btn-sm" title="CU-17 — Editar metadatos"
                        (click)="abrirEdicion(doc)">EDITAR</button>
                <a [routerLink]="['/dashboard/documentos', doc.id]" fragment="audit"
                   class="btn btn-ghost btn-sm" title="— Auditoría">Auditar</a>
              </td>
            </tr>
          </tbody>
        </table>
        </div>
        <ng-template #empty>
          <div style="padding:32px;text-align:center;color:var(--text-muted)">
            No hay documentos con los filtros seleccionados.
          </div>
        </ng-template>
      </div>
      <div class="card__footer" *ngIf="totalPages > 1" style="display:flex;justify-content:center;gap:8px;padding:12px">
        <button class="btn btn-ghost btn-sm" [disabled]="page === 0" (click)="cambiarPagina(page - 1)">← Anterior</button>
        <span style="font-family:var(--font-mono);font-size:11px;color:var(--text-muted);align-self:center">
          Pág. {{ page + 1 }} / {{ totalPages }}
        </span>
        <button class="btn btn-ghost btn-sm" [disabled]="page >= totalPages - 1" (click)="cambiarPagina(page + 1)">Siguiente →</button>
      </div>
    </div>

    <!-- Modal CU-17 edición rápida -->
    <div class="modal-overlay" *ngIf="editDoc" (click)="cerrarEdicion()">
      <div class="modal" (click)="$event.stopPropagation()">
        <div class="modal__header">EDITAR METADATOS </div>
        <div class="modal__body">
          <p style="font-size:11px;color:var(--text-muted);margin-bottom:12px">{{ editDoc.fileName }}</p>
          <div class="form-group">
            <label>Nombre de archivo</label>
            <input class="form-control" [(ngModel)]="editFileName"
                   [disabled]="editDoc.status !== 'AVAILABLE'">
          </div>
          <div class="form-group">
            <label>Medidor / N° cuenta</label>
            <input class="form-control" [(ngModel)]="editMeterId" placeholder="NIC o N° cuenta"
                   [disabled]="editDoc.status !== 'AVAILABLE'">
          </div>
          <div class="form-group">
            <label>Técnico asignado</label>
            <input class="form-control" [(ngModel)]="editTecnico" placeholder="Nombre del técnico"
                   [disabled]="editDoc.status !== 'AVAILABLE'">
          </div>
          <div class="form-group">
            <label>Estado</label>
            <select class="form-control" [(ngModel)]="editStatus" [disabled]="editDoc.status === 'PENDING'">
              <option *ngFor="let s of opcionesEstadoEdicion(editDoc.status)" [ngValue]="s.value">{{ s.label }}</option>
            </select>
            <p *ngIf="editDoc.status === 'PENDING'" style="font-size:10px;color:var(--text-muted);margin:6px 0 0">
              Confirme la subida antes de cambiar el estado.
            </p>
          </div>
          <div *ngIf="editError" class="alert alert-danger" style="margin-top:8px">{{ editError }}</div>
        </div>
        <div class="modal__footer">
          <button class="btn btn-ghost" (click)="cerrarEdicion()">CANCELAR</button>
          <button class="btn btn-primary" [disabled]="guardandoEdicion" (click)="guardarEdicion()">
            <span *ngIf="!guardandoEdicion">GUARDAR</span>
            <span *ngIf="guardandoEdicion"><i class="fa-solid fa-circle-notch fa-spin"></i></span>
          </button>
        </div>
      </div>
    </div>
  `,
})
export class DocumentosListComponent implements OnInit {
  documentos: DocumentResponse[] = [];
  loading = true;
  error = '';
  infoMsg = '';
  page = 0;
  totalPages = 0;
  totalElements = 0;
  filtroMeterId = '';
  filtroTecnico = '';
  filtroStatus: DocumentStatus = 'AVAILABLE';
  descargandoId: string | null = null;
  editDoc: DocumentResponse | null = null;
  editFileName = '';
  editMeterId = '';
  editTecnico = '';
  editStatus: DocumentStatus = 'AVAILABLE';
  editError = '';
  guardandoEdicion = false;

  constructor(private dms: DmsService, private route: ActivatedRoute) {}

  ngOnInit() {
    this.route.queryParamMap.subscribe((params) => {
      this.filtroMeterId = params.get('meterId') ?? params.get('cuenta') ?? '';
      this.filtroTecnico = params.get('tecnico') ?? '';
      this.cargar();
    });
  }

  cargar() {
    this.loading = true;
    this.error = '';
    this.dms
      .listDocuments(
        this.page,
        20,
        this.filtroMeterId.trim() || null,
        this.filtroStatus,
        this.filtroTecnico.trim() || null
      )
      .subscribe({
        next: (res) => {
          this.documentos = res.content;
          this.totalPages = res.totalPages;
          this.totalElements = res.totalElements;
          this.loading = false;
        },
        error: (err) => {
          this.error = err?.error?.message ?? 'No se pudo conectar con el servicio documental (puerto 8081).';
          this.loading = false;
        },
      });
  }

  aplicarFiltros() {
    this.page = 0;
    this.cargar();
  }

  limpiarFiltros() {
    this.filtroMeterId = '';
    this.filtroTecnico = '';
    this.filtroStatus = 'AVAILABLE';
    this.page = 0;
    this.cargar();
  }

  cambiarPagina(p: number) {
    this.page = p;
    this.cargar();
  }

  /** CU-16: genera URL pre-firmada y abre descarga */
  descargarCu16(doc: DocumentResponse) {
    this.descargandoId = doc.id;
    this.infoMsg = '';
    this.dms.openDownloadInNewTab(doc.id).subscribe({
      next: () => {
        this.descargandoId = null;
        this.infoMsg = `descarga iniciada para "${doc.fileName}". Acción auditada.`;
      },
      error: (err) => {
        this.descargandoId = null;
        this.error = err?.error?.message ?? 'Error al obtener URL de descarga .';
      },
    });
  }

  abrirEdicion(doc: DocumentResponse) {
    this.editDoc = doc;
    this.editFileName = doc.fileName;
    this.editMeterId = doc.meterId ?? '';
    this.editTecnico = doc.tecnicoAsignado ?? '';
    this.editStatus = doc.status;
    this.editError = '';
  }

  cerrarEdicion() {
    this.editDoc = null;
    this.editError = '';
  }

  guardarEdicion() {
    if (!this.editDoc) return;
    this.guardandoEdicion = true;
    this.editError = '';
    const body: UpdateDocumentRequest = {};

    if (this.editDoc.status === 'AVAILABLE') {
      body.fileName = this.editFileName.trim() || undefined;
      body.meterId = this.editMeterId.trim() || null;
      body.tecnicoAsignado = this.editTecnico.trim() || null;
    }
    if (this.editStatus !== this.editDoc.status) {
      body.status = this.editStatus;
    }

    this.dms
      .updateDocument(this.editDoc.id, body)
      .subscribe({
        next: () => {
          this.guardandoEdicion = false;
          this.infoMsg = `Documento "${this.editDoc!.fileName}" actualizado.`;
          this.cerrarEdicion();
          this.cargar();
        },
        error: (err) => {
          this.editError = err?.error?.message ?? 'Error al guardar cambios.';
          this.guardandoEdicion = false;
        },
      });
  }

  formatSize(bytes: number): string {
    if (!bytes) return '—';
    if (bytes < 1024) return `${bytes} B`;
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

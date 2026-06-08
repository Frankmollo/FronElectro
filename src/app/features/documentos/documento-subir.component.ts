import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DmsService } from '../../core/dms.service';
import { UploadLinkOptions } from '../../core/dms.models';
import { HurtosGraphqlService } from '../../core/hurtos-graphql.service';

const ALLOWED = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/tiff',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/msword',
  'application/acad',
  'image/vnd.dwg',
  'application/dwg',
];

type LinkMode = 'medidor' | 'cuenta' | 'tecnico' | 'none';

@Component({
  selector: 'app-documento-subir',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div style="margin-bottom:16px">
      <a routerLink="/dashboard/documentos" class="btn btn-ghost btn-sm">← VOLVER AL LISTADO</a>
    </div>

    <div class="page-header">
      <div>
        <h1>SUBIR <span>DOCUMENTO</span></h1>
        
      </div>
    </div>

    <div class="grid grid-responsive-2" style="gap:24px;align-items:start">
      <div style="display:flex;flex-direction:column;gap:16px">
        <div class="card">
          <div class="card__header"><i class="fa-solid fa-link"></i> VINCULAR DOCUMENTO</div>
          <div class="card__body">
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px">
              <button type="button" class="btn btn-sm"
                      [class.btn-primary]="linkMode === 'medidor'"
                      [class.btn-secondary]="linkMode !== 'medidor'"
                      (click)="linkMode = 'medidor'">
                <i class="fa-solid fa-gauge-high"></i> MEDIDOR
              </button>
              <button type="button" class="btn btn-sm"
                      [class.btn-primary]="linkMode === 'cuenta'"
                      [class.btn-secondary]="linkMode !== 'cuenta'"
                      (click)="linkMode = 'cuenta'">
                <i class="fa-solid fa-hashtag"></i> N° CUENTA
              </button>
              <button type="button" class="btn btn-sm"
                      [class.btn-primary]="linkMode === 'tecnico'"
                      [class.btn-secondary]="linkMode !== 'tecnico'"
                      (click)="linkMode = 'tecnico'">
                <i class="fa-solid fa-user-gear"></i> TÉCNICO
              </button>
              <button type="button" class="btn btn-sm"
                      [class.btn-primary]="linkMode === 'none'"
                      [class.btn-secondary]="linkMode !== 'none'"
                      (click)="linkMode = 'none'">
                SIN VINCULAR
              </button>
            </div>

            <ng-container *ngIf="linkMode === 'medidor' || linkMode === 'cuenta'">
              <div class="form-group">
                <label>{{ linkMode === 'medidor' ? 'Cuenta / medidor (fraude)' : 'N° de cuenta (fraude)' }}</label>
                <select class="form-control" [(ngModel)]="referencia" (ngModelChange)="onReferenciaSelect($event)">
                  <option value="">— Elija una cuenta —</option>
                  <option *ngFor="let c of cuentas" [value]="c.numero_cuenta">
                    {{ c.numero_cuenta }} — {{ c.nombre_cliente || 'Sin nombre' }}
                  </option>
                </select>
                <p *ngIf="cuentasLoading" style="font-size:10px;color:var(--text-muted);margin-top:6px">
                  <i class="fa-solid fa-circle-notch fa-spin"></i> Cargando cuentas...
                </p>
                <p *ngIf="cuentasError" style="font-size:10px;color:var(--danger);margin-top:6px">{{ cuentasError }}</p>
              </div>
              <div class="form-group">
                <label>{{ linkMode === 'medidor' ? 'O escribir medidor / N° cuenta' : 'O escribir N° de cuenta' }}</label>
                <input class="form-control" [(ngModel)]="referenciaManual"
                       [placeholder]="linkMode === 'medidor' ? 'Ej: MED-001, 1234567890' : 'Ej: 1234567890'">
              </div>
            </ng-container>

            <ng-container *ngIf="linkMode === 'tecnico'">
              <p style="font-size:11px;color:var(--text-muted);margin-bottom:12px;line-height:1.5">
                Elija el expediente del técnico: se guardan el nombre y la cuenta/medidor asignados.
              </p>
              <div class="form-group">
                <label>Expediente / técnico</label>
                <select class="form-control" [(ngModel)]="expedienteId" (ngModelChange)="onExpedienteSelect($event)">
                  <option value="">— Elija un expediente —</option>
                  <option *ngFor="let exp of expedientesConTecnico" [value]="exp.id">
                    {{ exp.tecnico_asignado }} — {{ exp.codigo }} · cuenta {{ exp.numero_cuenta }}
                  </option>
                </select>
                <p *ngIf="expedientesLoading" style="font-size:10px;color:var(--text-muted);margin-top:6px">
                  <i class="fa-solid fa-circle-notch fa-spin"></i> Cargando expedientes...
                </p>
                <p *ngIf="expedientesError" style="font-size:10px;color:var(--danger);margin-top:6px">{{ expedientesError }}</p>
              </div>
              <div *ngIf="cuentaExpediente" style="margin-bottom:12px;padding:10px;background:var(--bg-elevated);border-radius:var(--radius-sm);border:1px solid var(--border-subtle)">
                <div style="font-size:10px;color:var(--text-muted);font-family:var(--font-mono);text-transform:uppercase">Cuenta / medidor asignado</div>
                <div style="font-family:var(--font-mono);font-size:13px;color:var(--accent);margin-top:4px">{{ cuentaExpediente }}</div>
                <div *ngIf="expedienteCodigo" style="font-size:10px;color:var(--text-muted);margin-top:4px">Expediente {{ expedienteCodigo }}</div>
              </div>
              <div class="form-group">
                <label>O escribir técnico y cuenta manualmente</label>
                <input class="form-control" [(ngModel)]="tecnicoManual" placeholder="Nombre del técnico" style="margin-bottom:8px">
                <input class="form-control" [(ngModel)]="cuentaManual" placeholder="N° cuenta o medidor (fraude)">
              </div>
            </ng-container>

            <div *ngIf="linkMode === 'none'" style="font-size:11px;color:var(--text-muted);padding:8px 0">
              El documento se guardará sin referencia.
            </div>

            <div *ngIf="linkPreview" style="margin-top:12px;padding:10px;background:var(--bg-elevated);border-radius:var(--radius-sm);border:1px solid var(--accent-border)">
              <div style="font-size:10px;color:var(--text-muted);font-family:var(--font-mono);text-transform:uppercase">Vinculación a guardar</div>
              <div *ngIf="linkPreview.meterId" style="font-family:var(--font-mono);font-size:12px;margin-top:4px">
                Cuenta/medidor: <span style="color:var(--accent)">{{ linkPreview.meterId }}</span>
              </div>
              <div *ngIf="linkPreview.tecnicoAsignado" style="font-family:var(--font-mono);font-size:12px;margin-top:4px">
                Técnico: <span style="color:var(--accent)">{{ linkPreview.tecnicoAsignado }}</span>
              </div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card__header"><i class="fa-solid fa-cloud-arrow-up"></i> ARCHIVO</div>
          <div class="card__body">
            <div class="drop-zone"
                 [class.dragover]="isDragging"
                 [class.has-file]="selectedFile"
                 (dragover)="onDragOver($event)"
                 (dragleave)="isDragging = false"
                 (drop)="onDrop($event)"
                 (click)="fileInput.click()">
              <input #fileInput type="file" style="display:none"
                     accept=".pdf,.jpg,.jpeg,.png,.tiff,.xlsx,.xls,.doc,.docx,.dwg"
                     (change)="onFileSelected($event)">

              <div *ngIf="!selectedFile" style="text-align:center;padding:24px">
                <i class="fa-solid fa-file-arrow-up" style="font-size:36px;opacity:0.3;margin-bottom:12px"></i>
                <div style="font-family:var(--font-display);font-size:14px;font-weight:600">ARRASTRE O SELECCIONE ARCHIVO</div>
                <div style="font-size:10px;color:var(--text-muted);margin-top:8px;font-family:var(--font-mono)">
                  PDF, Word, Excel, imágenes, DWG — MÁX. 50 MB
                </div>
              </div>

              <div *ngIf="selectedFile" style="text-align:center;padding:16px">
                <i class="fa-solid fa-file-circle-check" style="font-size:32px;color:var(--success);margin-bottom:8px"></i>
                <div style="font-family:var(--font-mono);font-size:12px">{{ selectedFile.name }}</div>
                <div style="font-size:10px;color:var(--text-muted)">{{ formatSize(selectedFile.size) }}</div>
                <button class="btn btn-ghost btn-sm" style="margin-top:8px" (click)="clearFile($event)">✕ QUITAR</button>
              </div>
            </div>

            <button class="btn btn-primary" style="width:100%;margin-top:16px"
                    [disabled]="!selectedFile || uploading" (click)="subir()">
              <span *ngIf="!uploading"><i class="fa-solid fa-upload"></i> SUBIR A S3</span>
              <span *ngIf="uploading"><i class="fa-solid fa-circle-notch fa-spin"></i> SUBIENDO...</span>
            </button>

            <div *ngIf="mensaje" class="alert" [class.alert-success]="exito" [class.alert-danger]="!exito" style="margin-top:12px">
              {{ mensaje }}
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class DocumentoSubirComponent implements OnInit {
  cuentas: any[] = [];
  expedientesConTecnico: any[] = [];
  selectedFile: File | null = null;
  linkMode: LinkMode = 'medidor';
  referencia = '';
  referenciaManual = '';
  expedienteId = '';
  tecnicoManual = '';
  cuentaManual = '';
  cuentaExpediente = '';
  expedienteCodigo = '';
  isDragging = false;
  uploading = false;
  mensaje = '';
  exito = false;
  cuentasError = '';
  cuentasLoading = false;
  expedientesError = '';
  expedientesLoading = false;

  constructor(
    private dms: DmsService,
    private hurtosGql: HurtosGraphqlService,
    private route: ActivatedRoute
  ) {}

  ngOnInit() {
    this.cuentasLoading = true;
    this.hurtosGql.getCuentas({}, 1, 200).subscribe({
      next: (res: any) => {
        this.cuentas = res?.data ?? [];
        this.cuentasLoading = false;
        this.cuentasError = '';
      },
      error: () => {
        this.cuentasLoading = false;
        this.cuentasError = 'No se pudo cargar cuentas (¿hurtos :4000 activo?). Use el campo manual.';
      },
    });

    this.expedientesLoading = true;
    this.hurtosGql.fetchExpedientes({}, 1, 200).subscribe({
      next: (res: any) => {
        this.expedientesConTecnico = (res?.data ?? []).filter(
          (exp: any) => (exp.tecnico_asignado || '').trim()
        );
        this.expedientesLoading = false;
        this.expedientesError = '';
        this.aplicarQueryTecnico();
      },
      error: () => {
        this.expedientesLoading = false;
        this.expedientesError = 'No se pudo cargar expedientes. Use el campo manual.';
      },
    });

    this.route.queryParamMap.subscribe((params) => {
      this.queryTecnico = params.get('tecnico');
      this.queryCuenta = params.get('cuenta') ?? params.get('meterId');
      if (this.queryTecnico) {
        this.linkMode = 'tecnico';
        this.tecnicoManual = this.queryTecnico;
        if (this.queryCuenta) this.cuentaManual = this.queryCuenta;
        this.aplicarQueryTecnico();
        return;
      }
      const ref = params.get('meterId') ?? params.get('cuenta');
      if (ref) {
        this.referencia = ref;
        this.referenciaManual = ref;
        this.linkMode = params.get('meterId') ? 'medidor' : 'cuenta';
      }
    });
  }

  private queryTecnico: string | null = null;
  private queryCuenta: string | null = null;

  private aplicarQueryTecnico() {
    if (!this.queryTecnico || !this.expedientesConTecnico.length) return;
    const match = this.expedientesConTecnico.find((exp: any) => {
      const mismoTecnico = exp.tecnico_asignado === this.queryTecnico;
      if (!this.queryCuenta) return mismoTecnico;
      return mismoTecnico && exp.numero_cuenta === this.queryCuenta;
    });
    if (match) {
      this.expedienteId = match.id;
      this.onExpedienteSelect(match.id);
    }
  }

  get linkPreview(): UploadLinkOptions | null {
    return this.resolvedLink();
  }

  resolvedLink(): UploadLinkOptions | null {
    if (this.linkMode === 'none') return null;
    if (this.linkMode === 'tecnico') {
      const tecnico = this.tecnicoManual.trim();
      if (!tecnico) return null;
      const meterId = (this.cuentaExpediente || this.cuentaManual).trim();
      return {
        tecnicoAsignado: tecnico,
        meterId: meterId || null,
      };
    }
    const ref = (this.referenciaManual || this.referencia).trim();
    return ref ? { meterId: ref } : null;
  }

  onReferenciaSelect(numero: string) {
    if (numero) this.referenciaManual = numero;
  }

  onExpedienteSelect(id: string) {
    const exp = this.expedientesConTecnico.find((e: any) => e.id === id);
    if (!exp) {
      this.cuentaExpediente = '';
      this.expedienteCodigo = '';
      return;
    }
    this.tecnicoManual = (exp.tecnico_asignado || '').trim();
    this.cuentaExpediente = (exp.numero_cuenta || '').trim();
    this.expedienteCodigo = exp.codigo || '';
    this.cuentaManual = this.cuentaExpediente;
  }

  onDragOver(e: DragEvent) {
    e.preventDefault();
    this.isDragging = true;
  }

  onDrop(e: DragEvent) {
    e.preventDefault();
    this.isDragging = false;
    const file = e.dataTransfer?.files?.[0];
    if (file) this.setFile(file);
  }

  onFileSelected(e: Event) {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) this.setFile(file);
  }

  setFile(file: File) {
    if (file.size > 52428800) {
      this.mensaje = 'El archivo supera el límite de 50 MB.';
      this.exito = false;
      return;
    }
    if (file.type && !ALLOWED.includes(file.type)) {
      this.mensaje = `Tipo no permitido: ${file.type}`;
      this.exito = false;
      return;
    }
    this.selectedFile = file;
    this.mensaje = '';
  }

  clearFile(e: Event) {
    e.stopPropagation();
    this.selectedFile = null;
    this.mensaje = '';
  }

  subir() {
    if (!this.selectedFile) return;
    this.uploading = true;
    this.mensaje = '';
    const link = this.resolvedLink();
    this.dms.uploadFile(this.selectedFile, link).subscribe({
      next: (doc) => {
        this.exito = true;
        const parts: string[] = [];
        if (doc.meterId) parts.push(`cuenta/medidor: ${doc.meterId}`);
        if (doc.tecnicoAsignado) parts.push(`técnico: ${doc.tecnicoAsignado}`);
        const ref = parts.length ? ` (${parts.join(', ')})` : '';
        this.mensaje = `Documento "${doc.fileName}" registrado${ref}.`;
        this.selectedFile = null;
        this.uploading = false;
      },
      error: (err) => {
        this.exito = false;
        this.mensaje = err?.error?.message ?? err?.message ?? 'Error al subir el documento.';
        this.uploading = false;
      },
    });
  }

  formatSize(bytes: number): string {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
  }
}

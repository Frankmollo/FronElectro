import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HurtosGraphqlService } from '../../../core/hurtos-graphql.service';
import { AuthService } from '../../../core/auth.service';

@Component({
  selector: 'app-upload',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-header">
      <div>
        <h1>CARGA DE <span>REPORTES</span></h1>
        <p>SUBIDA Y PROCESAMIENTO DE ARCHIVOS EXCEL</p>
      </div>
    </div>

    <div class="grid grid-responsive-2" style="gap:24px;align-items:start">

      <!-- UPLOADER -->
      <div>
        <div class="card" style="margin-bottom:16px">
          <div class="card__header">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              <polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>
            </svg>
            NUEVO REPORTE
          </div>
          <div class="card__body">

            <!-- DROP ZONE -->
            <div class="drop-zone"
                 [class.dragover]="isDragging"
                 [class.has-file]="selectedFile"
                 (dragover)="onDragOver($event)"
                 (dragleave)="isDragging = false"
                 (drop)="onDrop($event)"
                 (click)="fileInput.click()">
              <input #fileInput type="file" accept=".xlsx,.xls" style="display:none"
                     (change)="onFileSelected($event)">

              <div *ngIf="!selectedFile">
                <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="opacity:0.3;margin-bottom:12px">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                  <polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>
                </svg>
                <div style="font-family:var(--font-display);font-size:14px;font-weight:600;margin-bottom:4px">
                  ARRASTRE EL ARCHIVO AQUÍ
                </div>
                <div style="font-size:11px;color:var(--text-muted);font-family:var(--font-mono)">
                  O HAGA CLIC PARA SELECCIONAR
                </div>
                <div style="font-size:10px;color:var(--text-muted);margin-top:8px;font-family:var(--font-mono)">
                  FORMATO: .XLSX / .XLS — MÁX. 50 MB
                </div>
              </div>

              <div *ngIf="selectedFile" style="display:flex;flex-direction:column;align-items:center;gap:8px">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--success)" stroke-width="2">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                  <polyline points="14 2 14 8 20 8"/>
                  <polyline points="9 15 11 17 15 13"/>
                </svg>
                <div style="font-family:var(--font-mono);font-size:12px;color:var(--text-primary)">{{ selectedFile.name }}</div>
                <div style="font-size:10px;color:var(--text-muted);font-family:var(--font-mono)">
                  {{ (selectedFile.size / 1024 / 1024).toFixed(2) }} MB
                </div>
                <button class="btn btn-ghost btn-sm" (click)="clearFile($event)">✕ QUITAR</button>
              </div>
            </div>

            <!-- OPCIONES -->
            <div style="margin-top:16px;display:flex;flex-direction:column;gap:12px">
              <div class="form-group">
                <label>Período del Reporte</label>
                <input class="form-control" type="text" [(ngModel)]="periodo"
                       placeholder="Ej: 2024-03 o MAR-2024">
              </div>
              <div class="form-group">
                <label>Usuario Responsable</label>
                <input class="form-control" type="text" [(ngModel)]="usuario"
                       placeholder="Nombre del analista">
              </div>
            </div>

            <!-- ACCIÓN -->
            <button class="btn btn-primary" style="width:100%;margin-top:16px;justify-content:center"
                    [disabled]="!selectedFile || uploading"
                    (click)="upload()">
              <div *ngIf="uploading" class="spinner" style="width:14px;height:14px;border-width:2px;border-top-color:var(--bg-base)"></div>
              <svg *ngIf="!uploading" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                <polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>
              </svg>
              {{ uploading ? 'PROCESANDO...' : 'CARGAR Y PROCESAR' }}
            </button>

            <!-- RESULTADO -->
            <div *ngIf="lastResult" style="margin-top:12px;padding:12px;border-radius:var(--radius-sm);display:flex;gap:8px;align-items:flex-start"
                 [style.background]="lastResult.success ? 'var(--success-dim)' : 'var(--danger-dim)'"
                 [style.border]="'1px solid ' + (lastResult.success ? 'var(--success)' : 'var(--danger)')">
              <span style="font-size:16px">{{ lastResult.success ? '✓' : '✗' }}</span>
              <div style="font-family:var(--font-mono);font-size:11px" [style.color]="lastResult.success ? 'var(--success)' : 'var(--danger)'">
                {{ lastResult.message }}
              </div>
            </div>
          </div>
        </div>

        <!-- INSTRUCCIONES -->
        <div class="card">
          <div class="card__header">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
            COLUMNAS ESPERADAS
          </div>
          <div class="card__body">
            <div *ngFor="let col of columnas" style="display:flex;gap-8px;padding:5px 0;border-bottom:1px solid var(--border-subtle);font-size:12px">
              <span style="font-family:var(--font-mono);color:var(--accent);min-width:160px">{{ col.nombre }}</span>
              <span style="color:var(--text-muted)">{{ col.desc }}</span>
            </div>
          </div>
        </div>

        <!-- CÓMO FUNCIONA -->
        <div class="card" style="margin-top: 16px;">
          <div class="card__header">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
            </svg>
            MOTOR DE ANÁLISIS: ISOLATION FOREST
          </div>
          <div class="card__body" style="font-size: 12px; color: var(--text-muted); line-height: 1.6;">
            <p style="margin-bottom: 8px; color: var(--text-primary); font-weight: 600;">Algoritmo Matemático (Sin conexión a internet)</p>
            <ol style="padding-left: 16px; margin: 0; display: flex; flex-direction: column; gap: 6px;">
              <li><strong>Convierte el Excel</strong> en una tabla virtual y revisa que existan las columnas de voltajes, corrientes y consumo mensual.</li>
              <li><strong>Feature Engineering:</strong> Crea nuevas columnas matemáticas (Promedios, desequilibrios porcentuales entre fases y relación de KWH por KW de potencia).</li>
              <li><strong>Pasa el "Antivirus" (Isolation Forest):</strong> Mete esos datos a un algoritmo de detección de anomalías que aísla estadísticamente a los medidores que se comportan raro en comparación con el 95% de la población normal.</li>
              <li><strong>Devuelve un JSON:</strong> Retorna la lista de cuentas atrapadas en esa red estadística.</li>
            </ol>
          </div>
        </div>
      </div>

      <!-- HISTORIAL -->
      <div class="card">
        <div class="card__header">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"/>
            <polyline points="12 6 12 12 16 14"/>
          </svg>
          HISTORIAL DE CARGAS
        </div>
        <div *ngIf="loadingHistorial" class="loading-overlay"><div class="spinner"></div></div>
        <div *ngIf="!loadingHistorial">
          <div *ngIf="!reportes?.length" class="empty-state">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              <polyline points="17 8 12 3 7 8"/>
            </svg>
            <p>No hay reportes cargados</p>
          </div>
          <div class="table-scroll" *ngIf="reportes?.length">
          <table class="erp-table">
            <thead>
              <tr>
                <th>Archivo</th>
                <th>Período</th>
                <th>Fecha Carga</th>
                <th>Registros</th>
                <th>Sospechosos</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let r of reportes" (click)="verDetalle(r.id)" style="cursor:pointer">
                <td class="primary" style="max-width:160px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" [title]="r.nombre_archivo">
                  {{ r.nombre_archivo }}
                </td>
                <td class="mono">{{ r.periodo || '—' }}</td>
                <td class="mono" style="white-space:nowrap">{{ r.fecha_carga | date:'dd/MM/yy HH:mm' }}</td>
                <td class="mono" style="text-align:right">{{ r.total_registros | number }}</td>
                <td style="text-align:right;font-family:var(--font-mono)" [style.color]="r.registros_sospechosos > 0 ? 'var(--danger)' : 'var(--text-muted)'">
                  {{ r.registros_sospechosos | number }}
                </td>
                <td>
                  <span [class]="'badge ' + r.estado.toLowerCase()">{{ r.estado }}</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- MODAL DETALLE REPORTE -->
    <div class="modal-backdrop" *ngIf="detalleModal" (click)="detalleModal = false">
      <div class="modal" (click)="$event.stopPropagation()" style="max-width: 600px;">
        <div class="modal__header">
          DETALLE DEL REPORTE
          <button class="btn btn-ghost btn-sm" (click)="detalleModal = false">✕</button>
        </div>
        <div class="modal__body" *ngIf="loadingDetalle">
          <div class="loading-overlay" style="position:relative;height:100px"><div class="spinner"></div></div>
        </div>
        <div class="modal__body" *ngIf="!loadingDetalle && !reporteDetalle">
          <div style="padding:20px;text-align:center;color:var(--danger)">
            <i class="fa-solid fa-triangle-exclamation"></i> Error al cargar el detalle del reporte o reporte no encontrado.
          </div>
        </div>
        <div class="modal__body" *ngIf="!loadingDetalle && reporteDetalle">
          <div class="grid grid-2" style="gap:12px;margin-bottom:16px">
            <div>
              <div style="font-size:9px;color:var(--text-muted);font-family:var(--font-mono)">ARCHIVO</div>
              <div style="font-size:13px;font-weight:600">{{ reporteDetalle.nombre_archivo }}</div>
            </div>
            <div>
              <div style="font-size:9px;color:var(--text-muted);font-family:var(--font-mono)">ESTADO</div>
              <div><span [class]="'badge ' + reporteDetalle.estado.toLowerCase()">{{ reporteDetalle.estado }}</span></div>
            </div>
            <div>
              <div style="font-size:9px;color:var(--text-muted);font-family:var(--font-mono)">USUARIO</div>
              <div style="font-size:13px">{{ reporteDetalle.usuario_carga || '—' }}</div>
            </div>
            <div>
              <div style="font-size:9px;color:var(--text-muted);font-family:var(--font-mono)">FECHA CARGA</div>
              <div style="font-size:13px">{{ reporteDetalle.fecha_carga | date:'medium' }}</div>
            </div>
          </div>
          <div *ngIf="reporteDetalle.error_detalle" style="padding:10px;background:var(--danger-dim);border:1px solid var(--danger);border-radius:4px;color:var(--danger);font-size:12px;font-family:var(--font-mono);margin-bottom:16px">
            {{ reporteDetalle.error_detalle }}
          </div>
          <div style="font-size:11px;font-weight:600;margin-bottom:8px;color:var(--text-muted)">
            CUENTAS SOSPECHOSAS ENCONTRADAS ({{ reporteDetalle.registros_sospechosos }})
          </div>
          <div style="max-height: 250px; overflow-y: auto; border: 1px solid var(--border-subtle); border-radius: var(--radius-sm);">
            <table class="erp-table" style="margin:0">
              <thead>
                <tr>
                  <th>Cuenta</th>
                  <th>Cliente</th>
                  <th>Riesgo</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let c of reporteDetalle.cuentas">
                  <td class="mono" style="font-size:11px">{{ c.numero_cuenta }}</td>
                  <td style="font-size:11px">{{ c.nombre_cliente }}</td>
                  <td><span [class]="'badge ' + c.nivel_riesgo.toLowerCase()" style="font-size:9px">{{ c.nivel_riesgo }}</span></td>
                </tr>
                <tr *ngIf="!reporteDetalle.cuentas?.length">
                  <td colspan="3" style="text-align:center;padding:16px;color:var(--text-muted)">Sin cuentas sospechosas registradas</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .drop-zone {
      border: 2px dashed var(--border);
      border-radius: var(--radius);
      padding: 32px;
      text-align: center;
      cursor: pointer;
      transition: all 0.2s;
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      min-height: 180px;
    }
    .drop-zone:hover, .drop-zone.dragover {
      border-color: var(--accent);
      background: var(--accent-dim);
    }
    .drop-zone.has-file {
      border-color: var(--success);
      background: var(--success-dim);
    }
  `],
})
export class UploadComponent implements OnInit, OnDestroy {
  selectedFile: File | null = null;
  isDragging = false;
  uploading = false;
  periodo = '';
  usuario = '';
  lastResult: { success: boolean; message: string } | null = null;
  reportes: any[] = [];
  loadingHistorial = true;
  private pollTimer?: ReturnType<typeof setInterval>;
  
  detalleModal = false;
  loadingDetalle = false;
  reporteDetalle: any = null;

  columnas = [
    { nombre: 'numero_cuenta', desc: 'Número/NIC de la cuenta' },
    { nombre: 'nombre_cliente', desc: 'Nombre del titular' },
    { nombre: 'direccion', desc: 'Dirección del suministro' },
    { nombre: 'sector / zona', desc: 'Sector geográfico' },
    { nombre: 'circuito', desc: 'Circuito eléctrico' },
    { nombre: 'consumo_promedio', desc: 'Consumo histórico kWh' },
    { nombre: 'consumo_actual', desc: 'Consumo período actual kWh' },
    { nombre: 'variacion_porcentual', desc: 'Variación % respecto al promedio' },
    { nombre: 'desequilibrio_fase', desc: 'SI/NO o 1/0' },
    { nombre: 'factor_desequilibrio', desc: 'Factor numérico de desequilibrio' },
    { nombre: 'nivel_riesgo', desc: 'BAJO / MEDIO / ALTO / CRITICO' },
    { nombre: 'lat / lng', desc: 'Coordenadas (opcional)' },
  ];

  constructor(private gql: HurtosGraphqlService, private auth: AuthService) {}

  ngOnInit() {
    this.loadHistorial();
  }

  ngOnDestroy() {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
    }
  }

  loadHistorial() {
    this.loadingHistorial = true;
    this.gql.fetchReportesExcel().subscribe({
      next: (data) => {
        this.reportes = data ?? [];
        this.loadingHistorial = false;
        this.schedulePollIfProcessing();
      },
      error: (err) => {
        this.loadingHistorial = false;
        this.lastResult = {
          success: false,
          message: `No se pudo cargar el historial: ${this.graphqlError(err)}`,
        };
      },
    });
  }

  private schedulePollIfProcessing() {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = undefined;
    }
    const pending = this.reportes.some((r) => r.estado === 'PROCESANDO');
    if (!pending) return;

    let attempts = 0;
    this.pollTimer = setInterval(() => {
      attempts += 1;
      this.gql.fetchReportesExcel().subscribe({
        next: (data) => {
          this.reportes = data ?? [];
          const stillPending = this.reportes.some((r) => r.estado === 'PROCESANDO');
          if (!stillPending || attempts >= 15) {
            clearInterval(this.pollTimer!);
            this.pollTimer = undefined;
          }
        },
      });
    }, 2000);
  }

  private graphqlError(err: any): string {
    return err?.graphQLErrors?.[0]?.message || err?.message || 'Error desconocido';
  }

  onDragOver(e: DragEvent) {
    e.preventDefault();
    this.isDragging = true;
  }

  onDrop(e: DragEvent) {
    e.preventDefault();
    this.isDragging = false;
    const file = e.dataTransfer?.files[0];
    if (file) this.setFile(file);
  }

  onFileSelected(e: Event) {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (file) this.setFile(file);
  }

  setFile(file: File) {
    if (!file.name.match(/\.(xlsx|xls)$/i)) {
      this.lastResult = { success: false, message: 'Formato no válido. Solo .xlsx o .xls' };
      return;
    }
    this.selectedFile = file;
    this.lastResult = null;
  }

  clearFile(e: Event) {
    e.stopPropagation();
    this.selectedFile = null;
    this.lastResult = null;
  }

  upload() {
    if (!this.selectedFile) return;
    this.uploading = true;
    this.lastResult = null;

    const responsable = this.usuario || this.auth.getCurrentUser()?.nombre || 'sistema';

    this.gql.cargarExcel(this.selectedFile, this.periodo || undefined, responsable)
      .subscribe({
        next: (res: any) => {
          const r = res.data?.cargarReporteExcel;
          const idPreview = r?.id ? String(r.id).slice(0, 8) : '—';
          this.lastResult = {
            success: true,
            message: `Reporte "${r?.nombre_archivo ?? 'archivo'}" cargado. Procesamiento iniciado (ID: ${idPreview}…). Revise el historial →`,
          };
          this.uploading = false;
          this.selectedFile = null;
          this.periodo = '';
          this.usuario = '';
          this.loadHistorial();
        },
        error: (err) => {
          this.lastResult = { success: false, message: `Error: ${this.graphqlError(err)}` };
          this.uploading = false;
        },
      });
  }

  verDetalle(id: string) {
    this.detalleModal = true;
    this.loadingDetalle = true;
    this.reporteDetalle = null;
    this.gql.getReporteExcel(id).subscribe({
      next: (data) => {
        this.reporteDetalle = data;
        this.loadingDetalle = false;
      },
      error: (err) => {
        console.error('Error fetching reporte detalle', err);
        this.loadingDetalle = false;
      }
    });
  }
}

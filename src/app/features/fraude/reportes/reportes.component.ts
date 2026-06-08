import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HurtosGraphqlService } from '../../../core/hurtos-graphql.service';

@Component({
  selector: 'app-reportes',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-header">
      <div>
        <h1>REPORTES Y <span>ESTADÍSTICAS</span></h1>
        <p>ANÁLISIS CUANTITATIVO DE GESTIÓN</p>
      </div>
      <button class="btn btn-primary" (click)="generarModal = true">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
        </svg>
        GENERAR REPORTE
      </button>
    </div>

    <!-- LISTADO REPORTES -->
    <div class="card">
      <div class="card__header">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/>
          <line x1="6" y1="20" x2="6" y2="14"/>
        </svg>
        REPORTES GENERADOS
      </div>

      <div *ngIf="loading" class="loading-overlay"><div class="spinner"></div></div>

      <div *ngIf="errorMsg" class="alert alert-danger" style="margin:12px 18px">{{ errorMsg }}</div>

      <div *ngIf="!loading">
        <div *ngIf="!reportes?.length" class="empty-state">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/>
            <line x1="6" y1="20" x2="6" y2="14"/>
          </svg>
          <p>No hay reportes generados aún. Haga clic en "Generar Reporte" para crear el primero.</p>
        </div>

        <div *ngFor="let r of reportes" class="reporte-item"
             (click)="selectedReporte = selectedReporte?.id === r.id ? null : r">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">
            <div style="display:flex;align-items:center;gap:10px">
              <span [class]="'badge ' + r.tipo.toLowerCase()" style="font-size:10px">{{ r.tipo }}</span>
              <span style="font-family:var(--font-mono);font-size:11px;color:var(--text-secondary)">
                {{ r.periodo_inicio | date:'dd/MM/yyyy' }} — {{ r.periodo_fin | date:'dd/MM/yyyy' }}
              </span>
            </div>
            <div style="display:flex;align-items:center;gap:12px">
              <span style="font-size:10px;color:var(--text-muted);font-family:var(--font-mono)">
                Generado {{ r.createdAt | date:'dd/MM/yyyy HH:mm' }}
              </span>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
                   [style.transform]="selectedReporte?.id===r.id?'rotate(180deg)':'rotate(0)'"
                   style="transition:transform 0.2s;color:var(--text-muted)">
                <polyline points="6 9 12 15 18 9"/>
              </svg>
            </div>
          </div>

          <!-- KPIs FILA -->
          <div class="kpi-grid-6">
            <div class="mini-kpi">
              <div class="mini-label">Cuentas Analizadas</div>
              <div class="mini-val">{{ r.total_cuentas_analizadas | number }}</div>
            </div>
            <div class="mini-kpi">
              <div class="mini-label">Sospechosas</div>
              <div class="mini-val" style="color:var(--warning)">{{ r.total_sospechosas | number }}</div>
            </div>
            <div class="mini-kpi">
              <div class="mini-label">Expedientes</div>
              <div class="mini-val">{{ r.total_expedientes | number }}</div>
            </div>
            <div class="mini-kpi">
              <div class="mini-label">Confirmados</div>
              <div class="mini-val" style="color:var(--danger)">{{ r.expedientes_confirmados | number }}</div>
            </div>
            <div class="mini-kpi">
              <div class="mini-label">Energía Rec. (kWh)</div>
              <div class="mini-val" style="color:var(--success)">{{ r.energia_recuperada_kwh | number:'1.0-0' }}</div>
            </div>
            <div class="mini-kpi">
              <div class="mini-label">Monto Recuperado</div>
              <div class="mini-val" style="color:var(--accent)">$ {{ r.monto_recuperado | number:'1.0-0' }}</div>
            </div>
          </div>

          <!-- DETALLE EXPANDIDO -->
          <div *ngIf="selectedReporte?.id === r.id && parsedData(r)" style="margin-top:14px;padding-top:14px;border-top:1px solid var(--border)">
            <div class="grid grid-3" style="gap:12px">
              <!-- Por riesgo -->
              <div>
                <div style="font-size:10px;color:var(--text-muted);font-family:var(--font-mono);text-transform:uppercase;margin-bottom:8px">
                  Cuentas por Nivel de Riesgo
                </div>
                <div *ngFor="let item of parsedData(r)?.cuentas_por_riesgo" style="display:flex;justify-content:space-between;padding:4px 0;border-bottom:1px solid var(--border-subtle)">
                  <span [class]="'badge ' + item.nivel_riesgo?.toLowerCase()" style="font-size:9px">{{ item.nivel_riesgo }}</span>
                  <span style="font-family:var(--font-mono);font-size:11px">{{ item.count }}</span>
                </div>
              </div>
              <!-- Por estado expediente -->
              <div>
                <div style="font-size:10px;color:var(--text-muted);font-family:var(--font-mono);text-transform:uppercase;margin-bottom:8px">
                  Expedientes por Estado
                </div>
                <div *ngFor="let item of parsedData(r)?.expedientes_por_estado" style="display:flex;justify-content:space-between;padding:4px 0;border-bottom:1px solid var(--border-subtle)">
                  <span style="font-size:11px;color:var(--text-secondary)">{{ item.estado?.split('_').join(' ') }}</span>
                  <span style="font-family:var(--font-mono);font-size:11px">{{ item.count }}</span>
                </div>
              </div>
              <!-- Por tipo irregularidad -->
              <div>
                <div style="font-size:10px;color:var(--text-muted);font-family:var(--font-mono);text-transform:uppercase;margin-bottom:8px">
                  Expedientes por Tipo
                </div>
                <div *ngFor="let item of parsedData(r)?.expedientes_por_tipo" style="display:flex;justify-content:space-between;padding:4px 0;border-bottom:1px solid var(--border-subtle)">
                  <span style="font-size:10px;color:var(--text-secondary);font-family:var(--font-mono)">{{ item.tipo_irregularidad?.split('_').join(' ') }}</span>
                  <span style="font-family:var(--font-mono);font-size:11px">{{ item.count }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- MODAL GENERAR -->
    <div class="modal-backdrop" *ngIf="generarModal" (click)="generarModal = false">
      <div class="modal" (click)="$event.stopPropagation()" style="max-width:440px">
        <div class="modal__header">
          GENERAR REPORTE ESTADÍSTICO
          <button class="btn btn-ghost btn-sm" (click)="generarModal = false">✕</button>
        </div>
        <div class="modal__body">
          <div style="display:flex;flex-direction:column;gap:12px">
            <div class="form-group">
              <label>Tipo de Reporte</label>
              <select class="form-control" [(ngModel)]="genInput.tipo">
                <option value="MENSUAL">Mensual</option>
                <option value="TRIMESTRAL">Trimestral</option>
                <option value="ANUAL">Anual</option>
                <option value="PERSONALIZADO">Personalizado</option>
              </select>
            </div>
            <div class="grid grid-2" style="gap:12px">
              <div class="form-group">
                <label>Período Inicio</label>
                <input class="form-control" type="date" [(ngModel)]="genInput.periodo_inicio">
              </div>
              <div class="form-group">
                <label>Período Fin</label>
                <input class="form-control" type="date" [(ngModel)]="genInput.periodo_fin">
              </div>
            </div>
            <div class="form-group">
              <label>Generado Por</label>
              <input class="form-control" [(ngModel)]="genInput.generado_por" placeholder="Nombre del analista...">
            </div>
            <p style="font-size:10px;color:var(--text-muted);font-family:var(--font-mono);line-height:1.5">
              El período fin debe incluir la fecha en que cargó el Excel (ej. si subió el 08/06, use fin ≥ 08/06).
            </p>
          </div>
        </div>
        <div class="modal__footer">
          <button class="btn btn-secondary" (click)="generarModal = false">CANCELAR</button>
          <button class="btn btn-primary" [disabled]="generando || !genInput.periodo_inicio || !genInput.periodo_fin"
                  (click)="generarReporte()">
            <div *ngIf="generando" class="spinner" style="width:13px;height:13px;border-width:2px;border-top-color:var(--bg-base)"></div>
            GENERAR
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .reporte-item {
      padding: 16px 18px;
      border-bottom: 1px solid var(--border-subtle);
      cursor: pointer;
      transition: background 0.1s;
    }
    .reporte-item:hover { background: var(--bg-elevated); }
    .mini-kpi {
      background: var(--bg-elevated);
      border-radius: var(--radius-sm);
      padding: 8px 10px;
    }
    .mini-label {
      font-size: 9px; color: var(--text-muted);
      font-family: var(--font-mono); text-transform: uppercase;
      margin-bottom: 4px;
    }
    .mini-val {
      font-family: var(--font-display); font-size: 17px;
      font-weight: 700; color: var(--text-primary);
    }
  `],
})
export class ReportesComponent implements OnInit {
  reportes: any[] = [];
  loading = true;
  generarModal = false;
  generando = false;
  errorMsg = '';
  selectedReporte: any = null;
  genInput = {
    tipo: 'MENSUAL',
    periodo_inicio: '',
    periodo_fin: '',
    generado_por: '',
  };

  constructor(private gql: HurtosGraphqlService) {
    const now = new Date();
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
    this.genInput.periodo_inicio = this.toDateInput(firstDay);
    this.genInput.periodo_fin = this.toDateInput(now);
  }

  private toDateInput(d: Date): string {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  ngOnInit() {
    this.cargarReportes();
  }

  cargarReportes() {
    this.loading = true;
    this.errorMsg = '';
    this.gql.fetchReportesEstadisticos().subscribe({
      next: (data) => { this.reportes = data; this.loading = false; },
      error: (err) => {
        this.loading = false;
        this.errorMsg = err?.message || 'No se pudieron cargar los reportes.';
      },
    });
  }

  generarReporte() {
    this.generando = true;
    this.errorMsg = '';
    this.gql.generarReporte(this.genInput).subscribe({
      next: () => {
        this.generando = false;
        this.generarModal = false;
        this.cargarReportes();
      },
      error: (err) => {
        this.generando = false;
        this.errorMsg = err?.message || 'Error al generar el reporte.';
      },
    });
  }

  parsedData(r: any): any {
    try { return r.datos_json ? JSON.parse(r.datos_json)?.detalle : null; }
    catch { return null; }
  }
}

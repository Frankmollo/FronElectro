import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HurtosGraphqlService } from '../../../core/hurtos-graphql.service';
import { AuthService } from '../../../core/auth.service';
import { TecnicosService, TecnicoUsuario } from '../../../core/tecnicos.service';

@Component({
  selector: 'app-cuentas',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-header">
      <div>
        <h1>CUENTAS <span>SOSPECHOSAS</span></h1>
        <p>DETECCIÓN Y GESTIÓN DE IRREGULARIDADES</p>
      </div>
      <div class="page-header-actions">
        <button class="btn btn-secondary" (click)="toggleDesequilibrio()" [class.btn-primary]="modoDesequilibrio">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
          </svg>
          DESEQUILIBRIO DE FASE
        </button>
        <button class="btn btn-secondary" [disabled]="!selectedIds.length" (click)="exportar()">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
            <polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
          </svg>
          EXPORTAR {{ selectedIds.length ? '(' + selectedIds.length + ')' : '' }}
        </button>
        <button class="btn btn-primary" [disabled]="!selectedIds.length" (click)="abrirCrearExpediente()">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/><line x1="12" y1="18" x2="12" y2="12"/><line x1="9" y1="15" x2="15" y2="15"/>
          </svg>
          CREAR EXPEDIENTE
        </button>
      </div>
    </div>

    <!-- FILTROS -->
    <div class="card" style="margin-bottom:16px">
      <div class="card__body filters-grid">
        <div class="form-group">
          <label>Buscar cuenta / cliente / dirección</label>
          <input class="form-control" [(ngModel)]="filtro.busqueda" (ngModelChange)="onFiltroChange()"
                 placeholder="Ingrese término de búsqueda...">
        </div>
        <div class="form-group">
          <label>Nivel de Riesgo</label>
          <select class="form-control" [(ngModel)]="filtro.nivel_riesgo" (ngModelChange)="onFiltroChange()">
            <option value="">Todos</option>
            <option value="CRITICO">Crítico</option>
            <option value="ALTO">Alto</option>
            <option value="MEDIO">Medio</option>
            <option value="BAJO">Bajo</option>
          </select>
        </div>
        <div class="form-group">
          <label>Estado</label>
          <select class="form-control" [(ngModel)]="filtro.estado" (ngModelChange)="onFiltroChange()">
            <option value="">Todos</option>
            <option value="PENDIENTE">Pendiente</option>
            <option value="EN_REVISION">En Revisión</option>
            <option value="INSPECCIONADO">Inspeccionado</option>
            <option value="CERRADO">Cerrado</option>
            <option value="EXPORTADO">Exportado</option>
          </select>
        </div>
        <div class="form-group">
          <label>Sector</label>
          <input class="form-control" [(ngModel)]="filtro.sector" (ngModelChange)="onFiltroChange()"
                 placeholder="Sector / Zona">
        </div>
        <div class="form-group" style="flex-direction:row;align-items:center;gap:8px">
          <input type="checkbox" id="deseq" [(ngModel)]="filtro.desequilibrio_fase" (ngModelChange)="onFiltroChange()"
                 style="accent-color:var(--accent)">
          <label for="deseq" style="font-size:11px;color:var(--text-secondary);cursor:pointer;text-transform:none;letter-spacing:normal">
            Solo con desequilibrio de fase
          </label>
        </div>
      </div>
    </div>

    <!-- TABLA PRINCIPAL / DESEQUILIBRIO -->
    <div class="card">
      <div class="card__header">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
        </svg>
        <span *ngIf="!modoDesequilibrio">
          LISTADO DE CUENTAS SOSPECHOSAS
          <span style="color:var(--text-muted);font-weight:400;margin-left:8px">
            — {{ total | number }} REGISTROS
          </span>
        </span>
        <span *ngIf="modoDesequilibrio" class="accent">REPORTE DE DESEQUILIBRIO DE FASE</span>
        <span style="margin-left:auto;font-size:10px;color:var(--text-muted)" *ngIf="selectedIds.length">
          {{ selectedIds.length }} SELECCIONADAS
        </span>
      </div>

      <div *ngIf="loadError" style="margin-bottom:16px;padding:12px;background:var(--danger-dim);border:1px solid var(--danger);border-radius:var(--radius-sm);color:var(--danger);font-family:var(--font-mono);font-size:11px">
        {{ loadError }}
      </div>

      <div *ngIf="loading" class="loading-overlay"><div class="spinner"></div> CARGANDO...</div>

      <ng-container *ngIf="!loading">
      <div class="table-scroll">
        <table class="erp-table" *ngIf="cuentas?.length; else noData">
          <thead>
            <tr>
              <th style="width:36px">
                <input type="checkbox" (change)="toggleAll($event)" style="accent-color:var(--accent)">
              </th>
              <th>N° Cuenta</th>
              <th>Cliente</th>
              <th>Sector</th>
              <th>Riesgo</th>
              <th>Cons. Promedio</th>
              <th>Cons. Actual</th>
              <th>Variación</th>
              <th *ngIf="modoDesequilibrio">Factor Desequil.</th>
              <th>Estado</th>
              <th>Expediente</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let c of cuentas">
              <td>
                <input type="checkbox" [checked]="isSelected(c.id)"
                       (change)="toggleSelect(c.id)" style="accent-color:var(--accent)">
              </td>
              <td class="mono primary">{{ c.numero_cuenta }}</td>
              <td>
                <div style="font-size:12px;color:var(--text-primary)">{{ c.nombre_cliente || '—' }}</div>
                <div style="font-size:10px;color:var(--text-muted)">{{ c.direccion || '' }}</div>
              </td>
              <td style="font-size:12px">{{ c.sector || '—' }}</td>
              <td>
                <span [class]="'badge ' + c.nivel_riesgo?.toLowerCase()">{{ c.nivel_riesgo }}</span>
              </td>
              <td class="mono" style="text-align:right">
                {{ c.consumo_promedio != null ? (c.consumo_promedio | number:'1.0-0') + ' kWh' : '—' }}
              </td>
              <td class="mono" style="text-align:right"
                  [style.color]="getConsumoColor(c)">
                {{ c.consumo_actual != null ? (c.consumo_actual | number:'1.0-0') + ' kWh' : '—' }}
              </td>
              <td class="mono" style="text-align:right"
                  [style.color]="(c.variacion_porcentual || 0) < -20 ? 'var(--danger)' : (c.variacion_porcentual || 0) > 20 ? 'var(--warning)' : 'var(--text-secondary)'">
                {{ c.variacion_porcentual != null ? ((c.variacion_porcentual > 0 ? '+' : '') + (c.variacion_porcentual | number:'1.1-1') + '%') : '—' }}
              </td>
              <td *ngIf="modoDesequilibrio" class="mono"
                  [style.color]="(c.factor_desequilibrio || 0) > 0.1 ? 'var(--danger)' : 'var(--text-secondary)'">
                {{ c.factor_desequilibrio | number:'1.4-4' }}
              </td>
              <td>
                <span [class]="'badge ' + c.estado?.toLowerCase()">{{ c.estado?.replace('_', ' ') }}</span>
              </td>
              <td>
                <span *ngIf="c.expediente" class="badge abierto" style="font-size:9px">
                  {{ c.expediente.codigo }}
                </span>
                <span *ngIf="!c.expediente" style="font-size:10px;color:var(--text-muted)">—</span>
              </td>
              <td>
                <div style="display:flex;gap:4px">
                  <button class="btn btn-ghost btn-sm" title="Ver detalle" (click)="verDetalle(c)">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                      <circle cx="12" cy="12" r="3"/>
                    </svg>
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
        <ng-template #noData>
          <div class="empty-state">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
            <p>No se encontraron cuentas con los filtros aplicados</p>
          </div>
        </ng-template>
        </div>

        <!-- PAGINACIÓN -->
        <div *ngIf="total > porPagina && !modoDesequilibrio"
             style="display:flex;align-items:center;justify-content:space-between;padding:12px 18px;border-top:1px solid var(--border)">
          <span style="font-family:var(--font-mono);font-size:10px;color:var(--text-muted)">
            PÁGINA {{ pagina }} DE {{ totalPaginas }} — {{ total | number }} REGISTROS
          </span>
          <div style="display:flex;gap:6px">
            <button class="btn btn-secondary btn-sm" [disabled]="pagina <= 1" (click)="cambiarPagina(pagina-1)">← ANT</button>
            <button class="btn btn-secondary btn-sm" [disabled]="pagina >= totalPaginas" (click)="cambiarPagina(pagina+1)">SIG →</button>
          </div>
        </div>
      </ng-container>
    </div>

    <!-- MODAL DETALLE -->
    <div class="modal-backdrop" *ngIf="cuentaDetalle" (click)="cuentaDetalle = null">
      <div class="modal" (click)="$event.stopPropagation()">
        <div class="modal__header">
          <span>CUENTA {{ cuentaDetalle.numero_cuenta }}</span>
          <span [class]="'badge ' + cuentaDetalle.nivel_riesgo?.toLowerCase()">{{ cuentaDetalle.nivel_riesgo }}</span>
          <button class="btn btn-ghost btn-sm" (click)="cuentaDetalle = null">✕</button>
        </div>
        <div class="modal__body">
          <div class="grid grid-2" style="gap:12px;margin-bottom:16px">
            <div class="form-group">
              <label>Cliente</label>
              <div style="color:var(--text-primary);font-size:13px">{{ cuentaDetalle.nombre_cliente || '—' }}</div>
            </div>
            <div class="form-group">
              <label>Dirección</label>
              <div style="color:var(--text-primary);font-size:13px">{{ cuentaDetalle.direccion || '—' }}</div>
            </div>
            <div class="form-group">
              <label>Sector / Circuito</label>
              <div style="font-family:var(--font-mono);color:var(--text-primary);font-size:12px">
                {{ cuentaDetalle.sector || '—' }} / {{ cuentaDetalle.circuito || '—' }}
              </div>
            </div>
            <div class="form-group">
              <label>Estado actual</label>
              <div style="display:flex;gap:8px;align-items:center">
                <span [class]="'badge ' + cuentaDetalle.estado?.toLowerCase()">{{ cuentaDetalle.estado }}</span>
                <select class="form-control" style="width:auto;padding:4px;font-size:11px;height:24px" 
                        [ngModel]="cuentaDetalle.estado" (ngModelChange)="cambiarEstadoCuenta(cuentaDetalle, $event)">
                  <option value="PENDIENTE" [disabled]="cuentaDetalle.estado!=='PENDIENTE'">Pendiente</option>
                  <option value="EN_REVISION">En Revisión</option>
                  <option value="INSPECCIONADO">Inspeccionado</option>
                  <option value="CERRADO">Cerrado</option>
                </select>
                <div *ngIf="actualizandoEstado" class="spinner" style="width:14px;height:14px;border-width:2px;border-top-color:var(--accent)"></div>
              </div>
            </div>
          </div>
          <div style="background:var(--bg-elevated);border-radius:var(--radius-sm);padding:14px;display:grid;grid-template-columns:1fr 1fr 1fr;gap:16px">
            <div>
              <div style="font-size:10px;color:var(--text-muted);font-family:var(--font-mono);text-transform:uppercase;margin-bottom:4px">Consumo Prom.</div>
              <div style="font-family:var(--font-display);font-size:18px;font-weight:700">{{ cuentaDetalle.consumo_promedio | number:'1.0-0' }} <span style="font-size:11px">kWh</span></div>
            </div>
            <div>
              <div style="font-size:10px;color:var(--text-muted);font-family:var(--font-mono);text-transform:uppercase;margin-bottom:4px">Consumo Actual</div>
              <div style="font-family:var(--font-display);font-size:18px;font-weight:700" [style.color]="getConsumoColor(cuentaDetalle)">
                {{ cuentaDetalle.consumo_actual | number:'1.0-0' }} <span style="font-size:11px">kWh</span>
              </div>
            </div>
            <div>
              <div style="font-size:10px;color:var(--text-muted);font-family:var(--font-mono);text-transform:uppercase;margin-bottom:4px">Variación</div>
              <div style="font-family:var(--font-display);font-size:18px;font-weight:700"
                   [style.color]="(cuentaDetalle.variacion_porcentual||0) < -20 ? 'var(--danger)' : 'var(--text-primary)'">
                {{ (cuentaDetalle.variacion_porcentual||0) > 0 ? '+' : '' }}{{ cuentaDetalle.variacion_porcentual | number:'1.1-1' }}%
              </div>
            </div>
          </div>
          <div *ngIf="cuentaDetalle.desequilibrio_fase"
               style="margin-top:12px;padding:10px 14px;background:var(--danger-dim);border:1px solid var(--danger);border-radius:var(--radius-sm);display:flex;align-items:center;gap:10px">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--danger)" stroke-width="2">
              <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
            </svg>
            <div style="font-family:var(--font-mono);font-size:11px;color:var(--danger)">
              DESEQUILIBRIO DE FASE DETECTADO — Factor: {{ cuentaDetalle.factor_desequilibrio | number:'1.4-4' }}
            </div>
          </div>
        </div>
        <div class="modal__footer">
          <button class="btn btn-secondary" (click)="cuentaDetalle = null">CERRAR</button>
          <button class="btn btn-primary" (click)="seleccionarYCrearExp(cuentaDetalle)">CREAR EXPEDIENTE</button>
        </div>
      </div>
    </div>

    <!-- MODAL CREAR EXPEDIENTE -->
    <div class="modal-backdrop" *ngIf="crearExpedienteModal" (click)="crearExpedienteModal = false">
      <div class="modal" (click)="$event.stopPropagation()">
        <div class="modal__header">
          NUEVO EXPEDIENTE
          <button class="btn btn-ghost btn-sm" (click)="crearExpedienteModal = false">✕</button>
        </div>
        <div class="modal__body">
          <div style="background:var(--info-dim);border:1px solid var(--info);border-radius:var(--radius-sm);padding:10px 14px;margin-bottom:16px;font-family:var(--font-mono);font-size:11px;color:var(--info)">
            Se crearán expedientes para {{ selectedIds.length }} cuenta(s) seleccionada(s)
          </div>
          <div class="grid grid-2" style="gap:12px">
            <div class="form-group">
              <label>Tipo de Irregularidad</label>
              <select class="form-control" [(ngModel)]="nuevoExp.tipo_irregularidad">
                <option value="HURTO_ENERGIA">Hurto de Energía</option>
                <option value="MANIPULACION_MEDIDOR">Manipulación de Medidor</option>
                <option value="CONEXION_DIRECTA">Conexión Directa</option>
                <option value="ADULTERACION_SELLO">Adulteración de Sello</option>
                <option value="OTRO">Otro</option>
              </select>
            </div>
            <div class="form-group">
              <label>Prioridad</label>
              <select class="form-control" [(ngModel)]="nuevoExp.prioridad">
                <option value="URGENTE">Urgente</option>
                <option value="ALTA">Alta</option>
                <option value="MEDIA">Media</option>
                <option value="BAJA">Baja</option>
              </select>
            </div>
            <div class="form-group" style="grid-column:1/-1">
              <label>Técnico Asignado <span style="color:var(--danger)">*</span></label>
              <select class="form-control" [(ngModel)]="nuevoExp.tecnico_asignado" required
                      [disabled]="cargandoTecnicos || !tecnicos.length">
                <option [ngValue]="''" disabled>
                  {{ cargandoTecnicos ? 'Cargando técnicos...' : '— Seleccionar técnico —' }}
                </option>
                <option *ngFor="let t of tecnicos" [ngValue]="t.nombre">{{ t.nombre }}</option>
              </select>
              <p *ngIf="errorTecnicos" class="text-small" style="margin-top:6px;color:var(--danger)">
                {{ errorTecnicos }}
              </p>
              <p *ngIf="!cargandoTecnicos && !errorTecnicos && !tecnicos.length" class="text-muted text-small" style="margin-top:6px">
                No hay técnicos. Ejecuta el seed o créalos en <strong>Admin → Usuarios</strong> (rol «Técnico de campo»).
              </p>
              <p *ngIf="nuevoExp.tecnico_asignado && tecnicoValido" class="text-small" style="margin-top:6px;color:var(--success)">
                Asignado a: <strong>{{ nuevoExp.tecnico_asignado }}</strong>
              </p>
            </div>
            <div class="form-group" style="grid-column:1/-1">
              <label>Observaciones Iniciales</label>
              <textarea class="form-control" [(ngModel)]="nuevoExp.observaciones" rows="3"
                        placeholder="Observaciones relevantes..."></textarea>
            </div>
          </div>
        </div>
        <div class="modal__footer">
          <button class="btn btn-secondary" (click)="crearExpedienteModal = false">CANCELAR</button>
          <button class="btn btn-primary" [disabled]="creandoExp || !tecnicoValido" (click)="crearExpedientes()">
            <div *ngIf="creandoExp" class="spinner" style="width:13px;height:13px;border-width:2px;border-top-color:var(--bg-base)"></div>
            CREAR EXPEDIENTES
          </button>
        </div>
      </div>
    </div>
  `,
})
export class CuentasComponent implements OnInit {
  cuentas: any[] = [];
  loading = true;
  loadError: string | null = null;
  modoDesequilibrio = false;
  filtro: any = { busqueda: '', nivel_riesgo: '', estado: '', sector: '', desequilibrio_fase: false };
  pagina = 1;
  porPagina = 25;
  total = 0;
  selectedIds: string[] = [];
  cuentaDetalle: any = null;
  crearExpedienteModal = false;
  creandoExp = false;
  nuevoExp = { tipo_irregularidad: 'HURTO_ENERGIA', prioridad: 'ALTA', tecnico_asignado: '', observaciones: '' };
  tecnicos: TecnicoUsuario[] = [];
  cargandoTecnicos = false;
  errorTecnicos: string | null = null;

  actualizandoEstado = false;

  private filtroTimeout: any;

  constructor(
    private gql: HurtosGraphqlService,
    private auth: AuthService,
    private tecnicosService: TecnicosService
  ) {}

  ngOnInit() {
    this.loadCuentas();
    this.cargarTecnicos();
  }

  get tecnicoValido(): boolean {
    return !!this.nuevoExp.tecnico_asignado &&
      this.tecnicos.some((t) => t.nombre === this.nuevoExp.tecnico_asignado);
  }

  cargarTecnicos() {
    this.cargandoTecnicos = true;
    this.errorTecnicos = null;
    this.tecnicosService.listarTecnicos().subscribe({
      next: (lista) => {
        this.tecnicos = lista;
        this.cargandoTecnicos = false;
        if (this.nuevoExp.tecnico_asignado && !this.tecnicoValido) {
          this.nuevoExp.tecnico_asignado = '';
        }
      },
      error: () => {
        this.tecnicos = [];
        this.cargandoTecnicos = false;
        this.errorTecnicos = 'No se pudo cargar técnicos. Verifique que ms-gestion-empresarial esté activo en :4001.';
      },
    });
  }

  resetNuevoExp() {
    this.nuevoExp = {
      tipo_irregularidad: 'HURTO_ENERGIA',
      prioridad: 'ALTA',
      tecnico_asignado: '',
      observaciones: '',
    };
  }

  get totalPaginas() { return Math.ceil(this.total / this.porPagina); }

  onFiltroChange() {
    clearTimeout(this.filtroTimeout);
    this.filtroTimeout = setTimeout(() => { this.pagina = 1; this.loadCuentas(); }, 400);
  }

  toggleDesequilibrio() {
    this.modoDesequilibrio = !this.modoDesequilibrio;
    this.loadCuentas();
  }

  loadCuentas() {
    this.loading = true;
    this.loadError = null;
    if (this.modoDesequilibrio) {
      this.gql.getCuentasDesequilibrio().subscribe({
        next: (data) => {
          this.cuentas = data ?? [];
          this.total = this.cuentas.length;
          this.loading = false;
        },
        error: (err) => {
          this.loading = false;
          this.cuentas = [];
          this.total = 0;
          this.loadError = this.graphqlError(err);
        },
      });
    } else {
      const filtroClean: any = {};
      if (this.filtro.busqueda) filtroClean.busqueda = this.filtro.busqueda;
      if (this.filtro.nivel_riesgo) filtroClean.nivel_riesgo = this.filtro.nivel_riesgo;
      if (this.filtro.estado) filtroClean.estado = this.filtro.estado;
      if (this.filtro.sector) filtroClean.sector = this.filtro.sector;
      if (this.filtro.desequilibrio_fase) filtroClean.desequilibrio_fase = true;

      this.gql.getCuentas(filtroClean, this.pagina, this.porPagina).subscribe({
        next: (data) => {
          this.cuentas = data?.data ?? [];
          this.total = data?.total ?? 0;
          this.loading = false;
        },
        error: (err) => {
          this.loading = false;
          this.cuentas = [];
          this.total = 0;
          this.loadError = this.graphqlError(err);
        },
      });
    }
  }

  private graphqlError(err: any): string {
    return err?.graphQLErrors?.[0]?.message || err?.message || 'Error al cargar cuentas';
  }

  cambiarPagina(p: number) { this.pagina = p; this.loadCuentas(); }

  isSelected(id: string) { return this.selectedIds.includes(id); }

  toggleSelect(id: string) {
    this.selectedIds = this.isSelected(id)
      ? this.selectedIds.filter((x) => x !== id)
      : [...this.selectedIds, id];
  }

  toggleAll(e: Event) {
    this.selectedIds = (e.target as HTMLInputElement).checked
      ? this.cuentas.map((c) => c.id)
      : [];
  }

  verDetalle(c: any) { this.cuentaDetalle = c; }

  seleccionarYCrearExp(c: any) {
    this.cuentaDetalle = null;
    this.selectedIds = [c.id];
    this.resetNuevoExp();
    this.cargarTecnicos();
    this.crearExpedienteModal = true;
  }

  abrirCrearExpediente() {
    this.resetNuevoExp();
    this.cargarTecnicos();
    this.crearExpedienteModal = true;
  }

  exportar() {
    this.gql.exportarCuentas(this.selectedIds).subscribe({
      next: (res: any) => {
        const url = res.data?.exportarCuentas;
        if (url) window.open(url, '_blank');
      },
    });
  }

  crearExpedientes() {
    if (!this.selectedIds.length || !this.tecnicoValido) return;
    this.creandoExp = true;
    const cuentas = this.cuentas.filter((c) => this.selectedIds.includes(c.id));
    const usuario = this.auth.getCurrentUser()?.nombre || 'sistema';
    const creates = cuentas.map((c) =>
      this.gql.crearExpediente({
        cuenta_id: c.id,
        tipo_irregularidad: this.nuevoExp.tipo_irregularidad,
        prioridad: this.nuevoExp.prioridad,
        observaciones: this.nuevoExp.observaciones,
        tecnico_asignado: this.nuevoExp.tecnico_asignado,
        usuario: usuario,
      }).toPromise()
    );
    Promise.all(creates).then(() => {
      this.creandoExp = false;
      this.crearExpedienteModal = false;
      this.selectedIds = [];
      this.loadCuentas();
    }).catch((err) => {
      this.creandoExp = false;
      this.loadError = err?.graphQLErrors?.[0]?.message || err?.message || 'Error al crear expediente(s)';
    });
  }

  getConsumoColor(c: any): string {
    const variacion = c.variacion_porcentual || 0;
    if (variacion < -30) return 'var(--danger)';
    if (variacion < -15) return 'var(--warning)';
    return 'var(--text-secondary)';
  }

  cambiarEstadoCuenta(c: any, nuevoEstado: string) {
    if (c.estado === nuevoEstado) return;
    this.actualizandoEstado = true;
    const usuario = this.auth.getCurrentUser()?.nombre || 'sistema';
    this.gql.actualizarEstadoCuenta(c.id, nuevoEstado, usuario).subscribe({
      next: () => {
        c.estado = nuevoEstado;
        this.actualizandoEstado = false;
        this.loadCuentas();
      },
      error: () => { this.actualizandoEstado = false; }
    });
  }
}

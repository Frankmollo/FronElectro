import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter, Subscription } from 'rxjs';
import { HurtosGraphqlService } from '../../../core/hurtos-graphql.service';
import { TecnicosService, TecnicoUsuario } from '../../../core/tecnicos.service';

@Component({
  selector: 'app-expedientes',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="page-header">
      <div>
        <h1>GESTIÓN DE <span>EXPEDIENTES</span></h1>
        <p>SEGUIMIENTO DE CASOS E INVESTIGACIONES</p>
      </div>
    </div>

    <!-- FILTROS -->
    <div class="card" style="margin-bottom:16px">
      <div class="card__body filters-grid">
        <div class="form-group">
          <label>Buscar por código / cuenta / cliente</label>
          <input class="form-control" [(ngModel)]="filtro.busqueda" (ngModelChange)="onFiltroChange()"
                 placeholder="EXP-2024-00001 / N° cuenta / nombre...">
        </div>
        <div class="form-group">
          <label>Estado</label>
          <select class="form-control" [(ngModel)]="filtro.estado" (ngModelChange)="onFiltroChange()">
            <option value="">Todos</option>
            <option value="ABIERTO">Abierto</option>
            <option value="EN_INVESTIGACION">En Investigación</option>
            <option value="INSPECCION_REALIZADA">Inspección Realizada</option>
            <option value="CONFIRMADO">Confirmado</option>
            <option value="DESESTIMADO">Desestimado</option>
            <option value="CERRADO">Cerrado</option>
          </select>
        </div>
        <div class="form-group">
          <label>Prioridad</label>
          <select class="form-control" [(ngModel)]="filtro.prioridad" (ngModelChange)="onFiltroChange()">
            <option value="">Todas</option>
            <option value="URGENTE">Urgente</option>
            <option value="ALTA">Alta</option>
            <option value="MEDIA">Media</option>
            <option value="BAJA">Baja</option>
          </select>
        </div>
        <div class="form-group">
          <label>Tipo</label>
          <select class="form-control" [(ngModel)]="filtro.tipo_irregularidad" (ngModelChange)="onFiltroChange()">
            <option value="">Todos</option>
            <option value="HURTO_ENERGIA">Hurto de Energía</option>
            <option value="MANIPULACION_MEDIDOR">Manip. Medidor</option>
            <option value="CONEXION_DIRECTA">Conexión Directa</option>
            <option value="ADULTERACION_SELLO">Adult. Sello</option>
            <option value="OTRO">Otro</option>
          </select>
        </div>
        <div class="form-group">
          <label>Técnico</label>
          <select class="form-control" [(ngModel)]="filtro.tecnico" (ngModelChange)="onFiltroChange()">
            <option value="">— Todos —</option>
            <option *ngFor="let t of tecnicos" [value]="t.nombre">{{ t.nombre }}</option>
          </select>
        </div>
      </div>
    </div>

    <!-- TABLA -->
    <div class="card">
      <div class="card__header">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
          <polyline points="14 2 14 8 20 8"/>
        </svg>
        EXPEDIENTES
        <span style="color:var(--text-muted);font-weight:400;margin-left:8px">— {{ total | number }} REGISTROS</span>
      </div>

      <div *ngIf="loadError" style="margin:12px 18px;padding:12px;background:var(--danger-dim);border:1px solid var(--danger);border-radius:var(--radius-sm);color:var(--danger);font-family:var(--font-mono);font-size:11px">
        {{ loadError }}
      </div>

      <div *ngIf="loading" class="loading-overlay"><div class="spinner"></div> CARGANDO...</div>

      <ng-container *ngIf="!loading">
      <div class="table-scroll">
        <table class="erp-table" *ngIf="expedientes?.length; else noData">
          <thead>
            <tr>
              <th>Código</th>
              <th>N° Cuenta</th>
              <th>Cliente</th>
              <th>Sector</th>
              <th>Tipo</th>
              <th>Estado</th>
              <th>Prioridad</th>
              <th>Técnico</th>
              <th>Apertura</th>
              <th>Energía (kWh)</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let exp of expedientes" class="row-clickable" [routerLink]="['/dashboard/fraude/expedientes', exp.id]">
              <td class="mono primary">{{ exp.codigo }}</td>
              <td class="mono">{{ exp.numero_cuenta }}</td>
              <td>
                <div style="font-size:12px;color:var(--text-primary)">{{ exp.nombre_cliente || '—' }}</div>
              </td>
              <td style="font-size:11px">{{ exp.sector || '—' }}</td>
              <td>
                <span style="font-size:10px;color:var(--text-secondary);font-family:var(--font-mono)">
                  {{ tipoLabel(exp.tipo_irregularidad) }}
                </span>
              </td>
              <td>
                <span [class]="'badge ' + estadoClass(exp.estado)">{{ exp.estado.split('_').join(' ') }}</span>
              </td>
              <td>
                <span [class]="'badge ' + exp.prioridad?.toLowerCase()">{{ exp.prioridad }}</span>
              </td>
              <td style="font-size:12px">{{ exp.tecnico_asignado || '—' }}</td>
              <td class="mono" style="font-size:11px;white-space:nowrap">{{ exp.fecha_apertura | date:'dd/MM/yy' }}</td>
              <td class="mono" style="text-align:right"
                  [style.color]="exp.energia_sustraida_kwh ? 'var(--danger)' : 'var(--text-muted)'">
                {{ exp.energia_sustraida_kwh ? (exp.energia_sustraida_kwh | number:'1.0-0') : '—' }}
              </td>
              <td class="actions-cell" (click)="$event.stopPropagation()">
                <a [routerLink]="['/dashboard/fraude/expedientes', exp.id]" class="btn btn-ghost btn-sm" title="Ver detalle">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                    <circle cx="12" cy="12" r="3"/>
                  </svg>
                </a>
              </td>
            </tr>
          </tbody>
        </table>
        <ng-template #noData>
          <div class="empty-state">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
              <polyline points="14 2 14 8 20 8"/>
            </svg>
            <p>No se encontraron expedientes</p>
          </div>
        </ng-template>
        </div>

        <!-- PAGINACIÓN -->
        <div *ngIf="total > porPagina"
             style="display:flex;align-items:center;justify-content:space-between;padding:12px 18px;border-top:1px solid var(--border)">
          <span style="font-family:var(--font-mono);font-size:10px;color:var(--text-muted)">
            PÁGINA {{ pagina }} DE {{ totalPaginas }}
          </span>
          <div style="display:flex;gap:6px">
            <button class="btn btn-secondary btn-sm" [disabled]="pagina<=1" (click)="cambiarPagina(pagina-1)">← ANT</button>
            <button class="btn btn-secondary btn-sm" [disabled]="pagina>=totalPaginas" (click)="cambiarPagina(pagina+1)">SIG →</button>
          </div>
        </div>
      </ng-container>
    </div>
  `,
  styles: [`
    .row-clickable { cursor: pointer; }
    .row-clickable:hover { background: rgba(245, 166, 35, 0.06); }
    .actions-cell { width: 48px; text-align: center; }
  `],
})
export class ExpedientesComponent implements OnInit, OnDestroy {
  expedientes: any[] = [];
  loading = true;
  loadError: string | null = null;
  filtro: any = { busqueda: '', estado: '', prioridad: '', tipo_irregularidad: '', tecnico: '' };
  tecnicos: TecnicoUsuario[] = [];
  pagina = 1;
  porPagina = 20;
  total = 0;
  private filtroTimeout: any;
  private navSub?: Subscription;

  constructor(
    private gql: HurtosGraphqlService,
    private router: Router,
    private tecnicosService: TecnicosService
  ) {}

  ngOnInit() {
    this.tecnicosService.listarTecnicos().subscribe({
      next: (lista) => { this.tecnicos = lista; },
      error: () => { this.tecnicos = []; },
    });
    this.loadExpedientes();
    this.navSub = this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe(() => {
        if (this.router.url.split('?')[0] === '/dashboard/fraude/expedientes') {
          this.loadExpedientes();
        }
      });
  }

  ngOnDestroy() {
    clearTimeout(this.filtroTimeout);
    this.navSub?.unsubscribe();
  }

  get totalPaginas() { return Math.ceil(this.total / this.porPagina); }

  onFiltroChange() {
    clearTimeout(this.filtroTimeout);
    this.filtroTimeout = setTimeout(() => { this.pagina = 1; this.loadExpedientes(); }, 400);
  }

  loadExpedientes() {
    this.loading = true;
    this.loadError = null;
    const filtroClean: any = {};
    if (this.filtro.busqueda) filtroClean.busqueda = this.filtro.busqueda;
    if (this.filtro.estado) filtroClean.estado = this.filtro.estado;
    if (this.filtro.prioridad) filtroClean.prioridad = this.filtro.prioridad;
    if (this.filtro.tipo_irregularidad) filtroClean.tipo_irregularidad = this.filtro.tipo_irregularidad;
    if (this.filtro.tecnico) filtroClean.tecnico = this.filtro.tecnico;

    this.gql.fetchExpedientes(filtroClean, this.pagina, this.porPagina).subscribe({
      next: (data) => {
        this.expedientes = data?.data ?? [];
        this.total = data?.total ?? 0;
        this.loading = false;
      },
      error: (err) => {
        this.loading = false;
        this.expedientes = [];
        this.total = 0;
        this.loadError = err?.graphQLErrors?.[0]?.message || err?.message || 'Error al cargar expedientes';
      },
    });
  }

  cambiarPagina(p: number) { this.pagina = p; this.loadExpedientes(); }

  estadoClass(estado: string): string {
    const map: any = {
      ABIERTO: 'abierto', EN_INVESTIGACION: 'procesando', INSPECCION_REALIZADA: 'medio',
      CONFIRMADO: 'critico', DESESTIMADO: 'cerrado', CERRADO: 'cerrado',
    };
    return map[estado] || 'pendiente';
  }

  tipoLabel(tipo: string): string {
    const map: any = {
      HURTO_ENERGIA: 'HURTO ENERGÍA', MANIPULACION_MEDIDOR: 'MANIP. MEDIDOR',
      CONEXION_DIRECTA: 'CONEX. DIRECTA', ADULTERACION_SELLO: 'ADULT. SELLO', OTRO: 'OTRO',
    };
    return map[tipo] || tipo;
  }
}

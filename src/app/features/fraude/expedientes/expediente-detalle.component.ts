import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { HurtosGraphqlService } from '../../../core/hurtos-graphql.service';
import { AuthService } from '../../../core/auth.service';
import { TecnicosService, TecnicoUsuario } from '../../../core/tecnicos.service';
import { resolverUbicacionExpediente, type UbicacionGPS } from '../../../core/geolocalizacion';

@Component({
  selector: 'app-expediente-detalle',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div style="margin-bottom:16px">
      <a routerLink="/dashboard/fraude/expedientes" class="btn btn-ghost btn-sm">← VOLVER A EXPEDIENTES</a>
    </div>

    <div *ngIf="loading" class="loading-overlay"><div class="spinner"></div> CARGANDO EXPEDIENTE...</div>

    <div *ngIf="!loading && loadError"
         style="padding:16px;background:var(--danger-dim);border:1px solid var(--danger);border-radius:var(--radius-sm);color:var(--danger);font-family:var(--font-mono);font-size:12px;margin-bottom:16px">
      {{ loadError }}
    </div>

    <div *ngIf="!loading && !loadError && !exp" class="empty-state" style="padding:40px">
      <p>Expediente no encontrado.</p>
      <a routerLink="/dashboard/fraude/expedientes" class="btn btn-secondary btn-sm" style="margin-top:12px">Volver al listado</a>
    </div>

    <ng-container *ngIf="!loading && exp">
      <!-- HEADER EXPEDIENTE -->
      <div style="display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:20px">
        <div>
          <div style="display:flex;align-items:center;gap:12px;margin-bottom:4px">
            <h1 style="font-size:22px;letter-spacing:0.04em">{{ exp.codigo }}</h1>
            <span [class]="'badge ' + estadoClass(exp.estado)" style="font-size:11px">{{ humanizeLabel(exp.estado) }}</span>
            <span [class]="'badge ' + exp.prioridad?.toLowerCase()">{{ exp.prioridad }}</span>
          </div>
          <div style="font-family:var(--font-mono);font-size:11px;color:var(--text-muted)">
            CUENTA {{ exp.numero_cuenta }} — APERTURA {{ exp.fecha_apertura | date:'dd/MM/yyyy' }}
          </div>
        </div>
        <div style="display:flex;gap:8px">
          <div style="display:flex; align-items: stretch;">
            <select class="form-control" style="border-top-right-radius:0; border-bottom-right-radius:0; max-width:180px; font-size:13px; padding-left:10px; background: rgba(255,255,255,0.05); border-color: rgba(255,255,255,0.1); color: #fff; height: auto;" [(ngModel)]="tipoDocActa">
              <option value="Acta de Infracción">Acta de Infracción</option>
              <option value="Reporte de Anomalía Técnica">Reporte de Anomalía Técnica</option>
              <option value="Aviso de Cobro Pre-Legal">Aviso de Cobro Pre-Legal</option>
              <option value="Dictamen Jurídico Interno">Dictamen Jurídico Interno</option>
            </select>
            <button class="btn" style="background:var(--accent-amber);color:#111;border:none;border-top-left-radius:0; border-bottom-left-radius:0;" (click)="generarActaIA()" [disabled]="generandoIA">
              <i class="fa-solid fa-brain" *ngIf="!generandoIA"></i>
              <div *ngIf="generandoIA" class="spinner" style="width:13px;height:13px;border-width:2px;border-top-color:#111;display:inline-block;vertical-align:middle;margin-right:5px"></div>
              GENERAR IA
            </button>
          </div>
          <button class="btn btn-secondary" (click)="abrirEdicion()">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
            </svg>
            EDITAR
          </button>
          <button class="btn btn-danger" *ngIf="exp.estado !== 'CERRADO'" (click)="cerrarModal = true">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"/>
              <line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>
            </svg>
            CERRAR CASO
          </button>
        </div>
      </div>

      <!-- BODY GRID -->
      <div class="grid grid-responsive-2-wide" style="gap:16px;align-items:start">

        <!-- COL IZQUIERDA -->
        <div style="display:flex;flex-direction:column;gap:16px">

          <!-- DATOS CUENTA -->
          <div class="card">
            <div class="card__header">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"/>
                <line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
              </svg>
              DATOS DE LA CUENTA
            </div>
            <div class="card__body">
              <div class="grid grid-2" style="gap:12px">
                <div class="form-group">
                  <label>Cliente</label>
                  <div class="info-val">{{ exp.nombre_cliente || '—' }}</div>
                </div>
                <div class="form-group">
                  <label>N° Cuenta</label>
                  <div class="info-val mono">{{ exp.numero_cuenta }}</div>
                </div>
                <div class="form-group">
                  <label>Dirección</label>
                  <div class="info-val">{{ exp.direccion || '—' }}</div>
                </div>
                <div class="form-group">
                  <label>Sector / Código catastral</label>
                  <div class="info-val mono">{{ exp.sector || '—' }}</div>
                </div>
                <div class="form-group" style="grid-column:1/-1" *ngIf="ubicacionTecnico as ut">
                  <label>Ubicación GPS del técnico (móvil)</label>
                  <div style="background:rgba(74,222,128,0.08);border:1px solid #4ade80;border-radius:var(--radius-sm);padding:12px 14px">
                    <div class="info-val mono" style="font-size:12px;margin-bottom:6px">
                      {{ ut.lat }}, {{ ut.lng }}
                    </div>
                    <div style="font-size:11px;color:var(--text-muted);margin-bottom:10px">
                      Registrado: {{ ut.fecha ? (ut.fecha | date:'dd/MM/yyyy HH:mm') : '—' }}
                    </div>
                    <a class="btn btn-primary btn-sm" [href]="ut.googleMapsUrl" target="_blank" rel="noopener">
                      VER UBICACIÓN DEL TÉCNICO
                    </a>
                  </div>
                </div>
                <div class="form-group" style="grid-column:1/-1" *ngIf="!ubicacionTecnico">
                  <p style="font-size:11px;color:var(--text-muted);margin:0">
                    Sin GPS de campo registrado aún (el técnico lo guarda desde la app móvil).
                  </p>
                </div>
                <div class="form-group" style="grid-column:1/-1" *ngIf="ubicacion as u">
                  <label>Ubicación del cliente (catastral / estimada)</label>
                  <div style="background:var(--accent-dim);border:1px solid var(--accent);border-radius:var(--radius-sm);padding:12px 14px">
                    <div class="info-val mono" style="font-size:12px;margin-bottom:6px">
                      {{ u.lat }}, {{ u.lng }}
                    </div>
                    <div style="font-size:11px;color:var(--text-muted);margin-bottom:10px">
                      <span *ngIf="u.distrito != null">Distrito {{ u.distrito }} · UV {{ u.uv }} · Manzano {{ u.manzano }}</span>
                      <span *ngIf="u.fuente"> — fuente: {{ u.fuente }}</span>
                    </div>
                    <a class="btn btn-secondary btn-sm" [href]="u.googleMapsUrl" target="_blank" rel="noopener">
                      IR AL PUNTO DEL CLIENTE
                    </a>
                  </div>
                </div>
                <div class="form-group" style="grid-column:1/-1" *ngIf="!ubicacion && exp.sector">
                  <p style="font-size:11px;color:var(--text-muted);margin:0">
                    El sector no tiene formato catastral (ej. 02.001.011.2000-1) para estimar GPS.
                  </p>
                </div>
                <div class="form-group">
                  <label>Tipo de Irregularidad</label>
                  <div class="info-val">{{ tipoLabel(exp.tipo_irregularidad) }}</div>
                </div>
                <div class="form-group">
                  <label>Técnico Asignado</label>
                  <div class="info-val">{{ exp.tecnico_asignado || '—' }}</div>
                </div>
              </div>
            </div>
          </div>

          <!-- DATOS ANÁLISIS (de cuenta sospechosa) -->
          <div class="card" *ngIf="exp.cuenta">
            <div class="card__header">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
              </svg>
              DATOS DE ANÁLISIS
              <span [class]="'badge ' + exp.cuenta.nivel_riesgo?.toLowerCase()" style="margin-left:auto">{{ exp.cuenta.nivel_riesgo }}</span>
            </div>
            <div class="card__body">
              <div class="grid grid-responsive-3" style="gap:12px;margin-bottom:12px">
                <div style="background:var(--bg-elevated);padding:12px;border-radius:var(--radius-sm)">
                  <div style="font-size:9px;color:var(--text-muted);font-family:var(--font-mono);text-transform:uppercase;margin-bottom:4px">Consumo Prom.</div>
                  <div style="font-family:var(--font-display);font-size:20px;font-weight:700">{{ exp.cuenta.consumo_promedio | number:'1.0-0' }}</div>
                  <div style="font-size:9px;color:var(--text-muted);font-family:var(--font-mono)">kWh</div>
                </div>
                <div style="background:var(--bg-elevated);padding:12px;border-radius:var(--radius-sm)" [style.background]="consumoBg(exp.cuenta)">
                  <div style="font-size:9px;color:var(--text-muted);font-family:var(--font-mono);text-transform:uppercase;margin-bottom:4px">Consumo Actual</div>
                  <div style="font-family:var(--font-display);font-size:20px;font-weight:700" [style.color]="consumoColor(exp.cuenta)">{{ exp.cuenta.consumo_actual | number:'1.0-0' }}</div>
                  <div style="font-size:9px;color:var(--text-muted);font-family:var(--font-mono)">kWh</div>
                </div>
                <div style="background:var(--bg-elevated);padding:12px;border-radius:var(--radius-sm)">
                  <div style="font-size:9px;color:var(--text-muted);font-family:var(--font-mono);text-transform:uppercase;margin-bottom:4px">Variación</div>
                  <div style="font-family:var(--font-display);font-size:20px;font-weight:700"
                       [style.color]="(exp.cuenta.variacion_porcentual||0)<-20?'var(--danger)':'var(--text-primary)'">
                    {{ (exp.cuenta.variacion_porcentual||0)>0?'+':'' }}{{ exp.cuenta.variacion_porcentual | number:'1.1-1' }}%
                  </div>
                </div>
              </div>
              <div *ngIf="exp.cuenta.desequilibrio_fase"
                   style="padding:10px 14px;background:var(--danger-dim);border:1px solid var(--danger);border-radius:var(--radius-sm);display:flex;align-items:center;gap:8px">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--danger)" stroke-width="2">
                  <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
                </svg>
                <span style="font-family:var(--font-mono);font-size:10px;color:var(--danger)">
                  DESEQUILIBRIO DE FASE — Factor: {{ exp.cuenta.factor_desequilibrio | number:'1.4-4' }}
                </span>
              </div>
            </div>
          </div>

          <!-- RESULTADOS INSPECCIÓN -->
          <div class="card" *ngIf="exp.estado === 'INSPECCION_REALIZADA' || exp.estado === 'CONFIRMADO' || exp.estado === 'CERRADO'">
            <div class="card__header">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
              </svg>
              RESULTADOS DE INSPECCIÓN
            </div>
            <div class="card__body">
              <div class="grid grid-2" style="gap:12px">
                <div>
                  <div style="font-size:9px;color:var(--text-muted);font-family:var(--font-mono);text-transform:uppercase;margin-bottom:4px">Fecha Inspección</div>
                  <div style="font-family:var(--font-mono);font-size:13px;color:var(--text-primary)">{{ exp.fecha_inspeccion ? (exp.fecha_inspeccion | date:'dd/MM/yyyy') : '—' }}</div>
                </div>
                <div>
                  <div style="font-size:9px;color:var(--text-muted);font-family:var(--font-mono);text-transform:uppercase;margin-bottom:4px">Energía Sustraída</div>
                  <div style="font-family:var(--font-display);font-size:20px;font-weight:700;color:var(--danger)">
                    {{ exp.energia_sustraida_kwh ? (exp.energia_sustraida_kwh | number:'1.2-2') + ' kWh' : '—' }}
                  </div>
                </div>
                <div style="grid-column:1/-1">
                  <div style="font-size:9px;color:var(--text-muted);font-family:var(--font-mono);text-transform:uppercase;margin-bottom:4px">Monto a Recuperar</div>
                  <div style="font-family:var(--font-display);font-size:22px;font-weight:700;color:var(--accent)">
                    {{ exp.monto_recuperar ? ('$ ' + (exp.monto_recuperar | number:'1.2-2')) : '—' }}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- OBSERVACIONES -->
          <div class="card" *ngIf="exp.observaciones">
            <div class="card__header">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
              </svg>
              OBSERVACIONES
            </div>
            <div class="card__body">
              <p style="font-size:13px;color:var(--text-secondary);line-height:1.6">{{ exp.observaciones }}</p>
            </div>
          </div>

          <!-- INFORME LEGAL IA -->
          <div class="card" *ngIf="informeIA" style="border: 1px solid var(--accent-amber); background: rgba(245, 158, 11, 0.05);">
            <div class="card__header" style="color: var(--accent-amber);">
              <i class="fa-solid fa-scale-balanced" style="margin-right: 6px;"></i>
              INFORME JURÍDICO (Generado por IA)
            </div>
            <div class="card__body" style="white-space: pre-wrap; font-size: 13px; color: var(--text-primary); line-height: 1.6;">
              {{ informeIA }}
            </div>
          </div>
        </div>

        <!-- COL DERECHA — BITÁCORA -->
        <div class="card" style="position:sticky;top:0">
          <div class="card__header">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
            </svg>
            BITÁCORA DEL CASO
            <button class="btn btn-ghost btn-sm" style="margin-left:auto" (click)="notaModal = true">+ NOTA</button>
          </div>
          <div class="card__body" style="max-height:calc(100vh - 200px);overflow-y:auto">
            <div *ngIf="exp.bitacora?.length; else noBitacora" class="timeline">
              <div *ngFor="let b of exp.bitacora"
                   class="timeline-item"
                   [class.accent]="b.accion === 'EXPEDIENTE_CREADO'"
                   [class.success]="b.accion === 'EXPEDIENTE_CERRADO'"
                   [class.danger]="b.estado_nuevo === 'CONFIRMADO'">
                <div class="time">{{ b.fecha | date:'dd/MM/yyyy HH:mm' }}</div>
                <div style="font-family:var(--font-mono);font-size:10px;font-weight:600;color:var(--text-primary);margin-top:2px">
                  {{ humanizeLabel(b.accion) }}
                </div>
                <div class="action" *ngIf="b.descripcion">{{ b.descripcion }}</div>
                <div *ngIf="b.estado_anterior || b.estado_nuevo"
                     style="display:flex;align-items:center;gap:4px;margin-top:4px">
                  <span *ngIf="b.estado_anterior" style="font-size:9px;background:var(--bg-elevated);padding:1px 5px;border-radius:2px;font-family:var(--font-mono);color:var(--text-muted)">
                    {{ b.estado_anterior }}
                  </span>
                  <span *ngIf="b.estado_anterior && b.estado_nuevo" style="font-size:10px;color:var(--text-muted)">→</span>
                  <span *ngIf="b.estado_nuevo" style="font-size:9px;background:var(--accent-dim);padding:1px 5px;border-radius:2px;font-family:var(--font-mono);color:var(--accent)">
                    {{ b.estado_nuevo }}
                  </span>
                </div>
                <div class="user" *ngIf="b.usuario">por {{ b.usuario }}</div>
              </div>
            </div>
            <ng-template #noBitacora>
              <div class="empty-state" style="padding:24px"><p>Sin registros en bitácora</p></div>
            </ng-template>
          </div>
        </div>
      </div>
    </ng-container>

    <!-- MODAL EDITAR -->
    <div class="modal-backdrop" *ngIf="editModal" (click)="editModal = false">
      <div class="modal" (click)="$event.stopPropagation()">
        <div class="modal__header">
          ACTUALIZAR EXPEDIENTE {{ exp?.codigo }}
          <button class="btn btn-ghost btn-sm" (click)="editModal = false">✕</button>
        </div>
        <div class="modal__body">
          <div class="grid grid-2" style="gap:12px">
            <div class="form-group">
              <label>Estado</label>
              <select class="form-control" [(ngModel)]="editData.estado">
                <option value="ABIERTO">Abierto</option>
                <option value="EN_INVESTIGACION">En Investigación</option>
                <option value="INSPECCION_REALIZADA">Inspección Realizada</option>
                <option value="CONFIRMADO">Confirmado</option>
                <option value="DESESTIMADO">Desestimado</option>
              </select>
            </div>
            <div class="form-group">
              <label>Prioridad</label>
              <select class="form-control" [(ngModel)]="editData.prioridad">
                <option value="URGENTE">Urgente</option>
                <option value="ALTA">Alta</option>
                <option value="MEDIA">Media</option>
                <option value="BAJA">Baja</option>
              </select>
            </div>
            <div class="form-group">
              <label>Técnico Asignado</label>
              <select class="form-control" [(ngModel)]="editData.tecnico_asignado"
                      [disabled]="cargandoTecnicos">
                <option [ngValue]="''">{{ cargandoTecnicos ? 'Cargando...' : '— Sin asignar —' }}</option>
                <option *ngIf="tecnicoAnteriorNoEnLista" [ngValue]="editData.tecnico_asignado">
                  {{ editData.tecnico_asignado }} (valor anterior)
                </option>
                <option *ngFor="let t of tecnicos" [ngValue]="t.nombre">{{ t.nombre }}</option>
              </select>
              <p *ngIf="errorTecnicos" class="text-small" style="margin-top:6px;color:var(--danger)">{{ errorTecnicos }}</p>
              <p *ngIf="!cargandoTecnicos && !errorTecnicos && !tecnicos.length" class="text-muted text-small" style="margin-top:6px">
                Crea técnicos en Admin → Usuarios (rol «Técnico de campo»).
              </p>
            </div>
            <div class="form-group">
              <label>Fecha Inspección</label>
              <input class="form-control" type="date" [(ngModel)]="editData.fecha_inspeccion">
            </div>
            <div class="form-group">
              <label>Energía Sustraída (kWh)</label>
              <input class="form-control" type="number" [(ngModel)]="editData.energia_sustraida_kwh">
            </div>
            <div class="form-group">
              <label>Monto a Recuperar ($)</label>
              <input class="form-control" type="number" [(ngModel)]="editData.monto_recuperar">
            </div>
            <div class="form-group" style="grid-column:1/-1">
              <label>Observaciones</label>
              <textarea class="form-control" [(ngModel)]="editData.observaciones" rows="3"></textarea>
            </div>
          </div>
        </div>
        <div class="modal__footer">
          <button class="btn btn-secondary" (click)="editModal = false">CANCELAR</button>
          <button class="btn btn-primary" [disabled]="saving" (click)="guardarEdicion()">
            <div *ngIf="saving" class="spinner" style="width:13px;height:13px;border-width:2px;border-top-color:var(--bg-base)"></div>
            GUARDAR CAMBIOS
          </button>
        </div>
      </div>
    </div>

    <!-- MODAL CERRAR -->
    <div class="modal-backdrop" *ngIf="cerrarModal" (click)="cerrarModal = false">
      <div class="modal" (click)="$event.stopPropagation()" style="max-width:450px">
        <div class="modal__header">
          CERRAR EXPEDIENTE {{ exp?.codigo }}
          <button class="btn btn-ghost btn-sm" (click)="cerrarModal = false">✕</button>
        </div>
        <div class="modal__body">
          <div style="background:var(--warning-dim);border:1px solid var(--warning);border-radius:var(--radius-sm);padding:10px 14px;margin-bottom:14px;font-family:var(--font-mono);font-size:11px;color:var(--warning)">
            Esta acción cerrará definitivamente el expediente.
          </div>
          <div class="form-group">
            <label>Observaciones de cierre</label>
            <textarea class="form-control" [(ngModel)]="cierreObs" rows="3"
                      placeholder="Motivo del cierre, resultado final..."></textarea>
          </div>
        </div>
        <div class="modal__footer">
          <button class="btn btn-secondary" (click)="cerrarModal = false">CANCELAR</button>
          <button class="btn btn-danger" [disabled]="saving" (click)="cerrarExpediente()">
            <div *ngIf="saving" class="spinner" style="width:13px;height:13px;border-width:2px;border-top-color:white"></div>
            CONFIRMAR CIERRE
          </button>
        </div>
      </div>
    </div>

    <!-- MODAL NOTA -->
    <div class="modal-backdrop" *ngIf="notaModal" (click)="notaModal = false">
      <div class="modal" (click)="$event.stopPropagation()" style="max-width:440px">
        <div class="modal__header">
          AGREGAR NOTA A BITÁCORA
          <button class="btn btn-ghost btn-sm" (click)="notaModal = false">✕</button>
        </div>
        <div class="modal__body">
          <div class="grid" style="gap:12px">
            <div class="form-group">
              <label>Acción / Tipo de Nota</label>
              <input class="form-control" [(ngModel)]="notaData.accion" placeholder="Ej: VISITA_CAMPO, LLAMADA, REVISION">
            </div>
            <div class="form-group">
              <label>Descripción</label>
              <textarea class="form-control" [(ngModel)]="notaData.descripcion" rows="3"
                        placeholder="Descripción detallada..."></textarea>
            </div>
            <div class="form-group">
              <label>Usuario</label>
              <input class="form-control" [(ngModel)]="notaData.usuario" placeholder="Su nombre...">
            </div>
          </div>
        </div>
        <div class="modal__footer">
          <button class="btn btn-secondary" (click)="notaModal = false">CANCELAR</button>
          <button class="btn btn-primary" [disabled]="saving" (click)="agregarNota()">AGREGAR NOTA</button>
        </div>
      </div>
    </div>
  `,
  styles: [`.info-val { font-size:13px; color:var(--text-primary); } .info-val.mono { font-family:var(--font-mono); }`],
})
export class ExpedienteDetalleComponent implements OnInit {
  exp: any = null;
  loading = true;
  loadError: string | null = null;
  editModal = false;
  cerrarModal = false;
  notaModal = false;
  saving = false;
  cierreObs = '';
  editData: any = {};
  notaData: any = { accion: '', descripcion: '', usuario: '' };
  
  generandoIA = false;
  informeIA = '';
  tipoDocActa = 'Acta de Infracción';
  tecnicos: TecnicoUsuario[] = [];
  cargandoTecnicos = false;
  errorTecnicos: string | null = null;

  constructor(
    private route: ActivatedRoute,
    private gql: HurtosGraphqlService,
    private auth: AuthService,
    private tecnicosService: TecnicosService
  ) {}

  get tecnicoAnteriorNoEnLista(): boolean {
    const nombre = this.editData.tecnico_asignado;
    return !!nombre && !this.tecnicos.some((t) => t.nombre === nombre);
  }

  get ubicacionTecnico(): { lat: number; lng: number; fecha?: string; googleMapsUrl: string } | null {
    if (!this.exp?.ubicacion_tecnico_lat || !this.exp?.ubicacion_tecnico_lng) return null;
    const lat = Number(this.exp.ubicacion_tecnico_lat);
    const lng = Number(this.exp.ubicacion_tecnico_lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    return {
      lat,
      lng,
      fecha: this.exp.ubicacion_tecnico_fecha,
      googleMapsUrl:
        this.exp.ubicacion_tecnico_maps_url || `https://www.google.com/maps?q=${lat},${lng}`,
    };
  }

  get ubicacion(): UbicacionGPS | null {
    if (!this.exp) return null;
    if (this.exp.coordenadas_lat != null && this.exp.coordenadas_lng != null) {
      const lat = Number(this.exp.coordenadas_lat);
      const lng = Number(this.exp.coordenadas_lng);
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        return {
          codigo: this.exp.codigo_catastral || this.exp.sector || '—',
          distrito: 0,
          uv: 0,
          manzano: 0,
          lat,
          lng,
          googleMapsUrl: this.exp.google_maps_url || `https://www.google.com/maps?q=${lat},${lng}`,
          fuente: 'coordenadas',
        };
      }
    }
    return resolverUbicacionExpediente({
      sector: this.exp.sector,
      direccion: this.exp.direccion,
    });
  }

  cargarTecnicos() {
    this.cargandoTecnicos = true;
    this.errorTecnicos = null;
    this.tecnicosService.listarTecnicos().subscribe({
      next: (lista) => {
        this.tecnicos = lista;
        this.cargandoTecnicos = false;
      },
      error: () => {
        this.tecnicos = [];
        this.cargandoTecnicos = false;
        this.errorTecnicos = 'No se pudo cargar técnicos (:4001).';
      },
    });
  }

  abrirEdicion() {
    this.cargarTecnicos();
    this.editModal = true;
  }

  ngOnInit() {
    this.cargarTecnicos();
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.loading = false;
      this.loadError = 'Identificador de expediente inválido.';
      return;
    }
    this.gql.fetchExpediente(id).subscribe({
      next: (data) => {
        if (!data) {
          this.exp = null;
          this.loadError = 'Expediente no encontrado.';
        } else {
          this.exp = data;
          this.loadError = null;
          this.editData = {
            estado: data.estado, prioridad: data.prioridad,
            tecnico_asignado: data.tecnico_asignado || '',
            observaciones: data.observaciones || '',
            fecha_inspeccion: data.fecha_inspeccion ? data.fecha_inspeccion.split('T')[0] : '',
            energia_sustraida_kwh: data.energia_sustraida_kwh || null,
            monto_recuperar: data.monto_recuperar || null,
          };
        }
        this.loading = false;
      },
      error: (err) => {
        this.loading = false;
        this.exp = null;
        this.loadError =
          err?.graphQLErrors?.[0]?.message || err?.message || 'Error al cargar el expediente.';
      },
    });
  }

  guardarEdicion() {
    this.saving = true;
    const usuario = this.auth.getCurrentUser()?.nombre || 'sistema';
    const input = { ...this.editData, usuario: usuario };
    this.gql.actualizarExpediente(this.exp.id, input).subscribe({
      next: (res: any) => {
        const updated = res.data?.actualizarExpediente;
        this.exp = { ...this.exp, ...updated };
        this.saving = false;
        this.editModal = false;
      },
      error: () => { this.saving = false; },
    });
  }

  cerrarExpediente() {
    this.saving = true;
    const usuario = this.auth.getCurrentUser()?.nombre || 'sistema';
    this.gql.cerrarExpediente(this.exp.id, this.cierreObs, usuario).subscribe({
      next: (res: any) => {
        const updated = res.data?.cerrarExpediente;
        this.exp = { ...this.exp, ...updated };
        this.saving = false;
        this.cerrarModal = false;
      },
      error: () => { this.saving = false; },
    });
  }

  agregarNota() {
    if (!this.notaData.accion) return;
    this.saving = true;
    const usuario = this.notaData.usuario || this.auth.getCurrentUser()?.nombre || 'sistema';
    this.gql
      .agregarBitacora(this.exp.id, this.notaData.accion, this.notaData.descripcion, usuario)
      .subscribe({
      next: (res: any) => {
        const nota = res.data?.agregarBitacora;
        this.exp = { ...this.exp, bitacora: [nota, ...(this.exp.bitacora || [])] };
        this.saving = false;
        this.notaModal = false;
        this.notaData = { accion: '', descripcion: '', usuario: '' };
      },
      error: () => { this.saving = false; },
    });
  }

  estadoClass(estado: string) {
    const m: any = {
      ABIERTO: 'abierto', EN_INVESTIGACION: 'procesando', INSPECCION_REALIZADA: 'medio',
      CONFIRMADO: 'critico', CERRADO: 'cerrado', DESESTIMADO: 'cerrado',
    };
    return m[estado] || 'pendiente';
  }

  tipoLabel(tipo: string) {
    const m: any = {
      HURTO_ENERGIA: 'Hurto de Energía', MANIPULACION_MEDIDOR: 'Manipulación de Medidor',
      CONEXION_DIRECTA: 'Conexión Directa', ADULTERACION_SELLO: 'Adulteración de Sello', OTRO: 'Otro',
    };
    return m[tipo] || tipo;
  }

  consumoColor(c: any) {
    return (c.variacion_porcentual || 0) < -20 ? 'var(--danger)' : 'var(--text-primary)';
  }
  consumoBg(c: any) {
    return (c.variacion_porcentual || 0) < -20 ? 'var(--danger-dim)' : 'var(--bg-elevated)';
  }

  humanizeLabel(value: string | null | undefined) {
    return (value || '').split('_').join(' ');
  }

  generarActaIA() {
    this.generandoIA = true;
    this.gql.redactarExpedienteIA(this.exp.id, this.tipoDocActa).subscribe({
      next: (res: any) => {
        this.informeIA = res.data?.redactarExpedienteIA;
        this.generandoIA = false;
      },
      error: () => {
        this.informeIA = 'Error al generar el informe con Inteligencia Artificial.';
        this.generandoIA = false;
      }
    });
  }
}

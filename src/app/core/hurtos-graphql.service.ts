import { Injectable } from '@angular/core';
import { Apollo, gql } from 'apollo-angular';
import { map } from 'rxjs';
import { hurtosApollo } from './graphql.provider';
import { environment } from '../../environments/environment';

const CUENTA_FIELDS = gql`
  fragment CuentaFields on CuentaSospechosa {
    id numero_cuenta nombre_cliente direccion sector circuito
    nivel_riesgo consumo_promedio consumo_actual variacion_porcentual
    desequilibrio_fase factor_desequilibrio estado createdAt
    expediente { id codigo estado prioridad }
  }
`;

const EXPEDIENTE_FIELDS = gql`
  fragment ExpedienteFields on Expediente {
    id codigo numero_cuenta nombre_cliente direccion sector
    tipo_irregularidad estado prioridad fecha_apertura fecha_inspeccion fecha_cierre
    tecnico_asignado observaciones energia_sustraida_kwh monto_recuperar
    coordenadas_lat coordenadas_lng google_maps_url codigo_catastral
    ubicacion_tecnico_lat ubicacion_tecnico_lng ubicacion_tecnico_fecha ubicacion_tecnico_maps_url
    createdAt
  }
`;

export const DASHBOARD_QUERY = gql`
  query Dashboard {
    dashboardStats {
      total_reportes
      total_registros_analizados
      total_sospechosos_detectados
      total_cuentas_sospechosas
      total_expedientes
      expedientes_abiertos
      expedientes_confirmados
      energia_desviada_kwh
      energia_recuperada_kwh
      monto_recuperado
      cuentas_por_riesgo { bajo medio alto critico }
      expedientes_por_estado { estado cantidad }
      ultimo_reporte { id nombre_archivo fecha_carga estado total_registros registros_sospechosos }
      actividad_reciente { id accion descripcion usuario fecha estado_nuevo }
    }
  }
`;

export const CUENTAS_QUERY = gql`
  ${CUENTA_FIELDS}
  query CuentasSospechosas($filtro: FiltroCuentas, $pagina: Int, $porPagina: Int) {
    cuentasSospechosas(filtro: $filtro, pagina: $pagina, por_pagina: $porPagina) {
      total pagina por_pagina
      data { ...CuentaFields }
    }
  }
`;

export const CUENTAS_DESEQUILIBRIO_QUERY = gql`
  ${CUENTA_FIELDS}
  query CuentasDesequilibrio($reporteId: ID) {
    cuentasConDesequilibrio(reporte_id: $reporteId) { ...CuentaFields }
  }
`;

export const EXPEDIENTES_QUERY = gql`
  ${EXPEDIENTE_FIELDS}
  query Expedientes($filtro: FiltroExpedientes, $pagina: Int, $porPagina: Int) {
    expedientes(filtro: $filtro, pagina: $pagina, por_pagina: $porPagina) {
      total pagina por_pagina
      data {
        ...ExpedienteFields
        bitacora { id accion descripcion usuario fecha estado_anterior estado_nuevo }
        cuenta { id numero_cuenta nombre_cliente nivel_riesgo }
      }
    }
  }
`;

export const EXPEDIENTE_DETALLE_QUERY = gql`
  ${EXPEDIENTE_FIELDS}
  query ExpedienteDetalle($id: ID!) {
    expediente(id: $id) {
      ...ExpedienteFields
      bitacora { id accion descripcion usuario fecha estado_anterior estado_nuevo }
      cuenta {
        id numero_cuenta nombre_cliente direccion sector circuito
        nivel_riesgo consumo_promedio consumo_actual variacion_porcentual
        desequilibrio_fase factor_desequilibrio estado
      }
    }
  }
`;

export const REPORTES_EXCEL_QUERY = gql`
  query ReportesExcel {
    reportesExcel {
      id nombre_archivo fecha_carga usuario_carga estado
      total_registros registros_sospechosos periodo error_detalle createdAt
    }
  }
`;

export const REPORTE_EXCEL_DETALLE_QUERY = gql`
  query ReporteExcelDetalle($id: ID!) {
    reporteExcel(id: $id) {
      id nombre_archivo fecha_carga usuario_carga estado
      total_registros registros_sospechosos periodo error_detalle createdAt
      cuentas {
        id numero_cuenta nombre_cliente nivel_riesgo estado factor_desequilibrio
      }
    }
  }
`;

export const REPORTES_ESTADISTICOS_QUERY = gql`
  query ReportesEstadisticos {
    reportesEstadisticos {
      id tipo periodo_inicio periodo_fin total_cuentas_analizadas total_sospechosas
      total_expedientes expedientes_confirmados energia_recuperada_kwh monto_recuperado
      generado_por datos_json createdAt
    }
  }
`;

export const CARGAR_EXCEL_MUTATION = gql`
  mutation CargarReporte($archivo: Upload!, $periodo: String, $usuario: String) {
    cargarReporteExcel(archivo: $archivo, periodo: $periodo, usuario: $usuario) {
      id nombre_archivo estado total_registros registros_sospechosos
    }
  }
`;

export const ACTUALIZAR_ESTADO_CUENTA_MUTATION = gql`
  mutation ActualizarEstadoCuenta($id: ID!, $estado: EstadoCuenta!, $usuario: String) {
    actualizarEstadoCuenta(id: $id, estado: $estado, usuario: $usuario) {
      id estado
    }
  }
`;

export const EXPORTAR_CUENTAS_MUTATION = gql`
  mutation ExportarCuentas($ids: [ID!]!) {
    exportarCuentas(ids: $ids, formato: "xlsx")
  }
`;

export const CREAR_EXPEDIENTE_MUTATION = gql`
  mutation CrearExpediente($input: CrearExpedienteInput!) {
    crearExpediente(input: $input) {
      id codigo estado prioridad fecha_apertura
    }
  }
`;

export const ACTUALIZAR_EXPEDIENTE_MUTATION = gql`
  mutation ActualizarExpediente($id: ID!, $input: ActualizarExpedienteInput!) {
    actualizarExpediente(id: $id, input: $input) {
      id codigo estado prioridad observaciones
      bitacora { id accion descripcion usuario fecha }
    }
  }
`;

export const CERRAR_EXPEDIENTE_MUTATION = gql`
  mutation CerrarExpediente($id: ID!, $observaciones: String, $usuario: String) {
    cerrarExpediente(id: $id, observaciones: $observaciones, usuario: $usuario) {
      id codigo estado fecha_cierre
    }
  }
`;

export const GENERAR_REPORTE_MUTATION = gql`
  mutation GenerarReporte($input: GenerarReporteInput!) {
    generarReporteEstadistico(input: $input) {
      id tipo periodo_inicio periodo_fin total_cuentas_analizadas total_sospechosas
      total_expedientes expedientes_confirmados energia_recuperada_kwh monto_recuperado
      generado_por datos_json createdAt
    }
  }
`;

export const AGREGAR_BITACORA_MUTATION = gql`
  mutation AgregarBitacora($expediente_id: ID!, $accion: String!, $descripcion: String, $usuario: String) {
    agregarBitacora(expediente_id: $expediente_id, accion: $accion, descripcion: $descripcion, usuario: $usuario) {
      id accion descripcion usuario fecha
    }
  }
`;

export const REDACTAR_EXPEDIENTE_IA_MUTATION = gql`
  mutation RedactarExpedienteIA($expediente_id: ID!, $tipoDocumento: String) {
    redactarExpedienteIA(expediente_id: $expediente_id, tipoDocumento: $tipoDocumento)
  }
`;

@Injectable({ providedIn: 'root' })
export class HurtosGraphqlService {
  private readonly client;

  constructor(apollo: Apollo) {
    this.client = hurtosApollo(apollo);
  }

  getDashboard() {
    return this.client
      .query({
        query: DASHBOARD_QUERY,
        fetchPolicy: 'network-only',
      })
      .pipe(map((r: any) => r.data?.dashboardStats));
  }

  getCuentas(filtro?: any, pagina = 1, porPagina = 20) {
    return this.client
      .query({
        query: CUENTAS_QUERY,
        variables: { filtro, pagina, porPagina },
        fetchPolicy: 'network-only',
      })
      .pipe(map((r: any) => r.data.cuentasSospechosas));
  }

  getCuentasDesequilibrio(reporteId?: string) {
    return this.client
      .query({
        query: CUENTAS_DESEQUILIBRIO_QUERY,
        variables: { reporteId },
        fetchPolicy: 'network-only',
      })
      .pipe(map((r: any) => r.data.cuentasConDesequilibrio));
  }

  getExpedientes(filtro?: any, pagina = 1, porPagina = 20) {
    return this.client
      .watchQuery({ query: EXPEDIENTES_QUERY, variables: { filtro, pagina, porPagina } })
      .valueChanges.pipe(map((r: any) => r.data.expedientes));
  }

  fetchExpedientes(filtro?: any, pagina = 1, porPagina = 20) {
    return this.client
      .query({
        query: EXPEDIENTES_QUERY,
        variables: { filtro, pagina, porPagina },
        fetchPolicy: 'network-only',
      })
      .pipe(map((r: any) => r.data.expedientes));
  }

  getExpediente(id: string) {
    return this.client
      .watchQuery({ query: EXPEDIENTE_DETALLE_QUERY, variables: { id } })
      .valueChanges.pipe(map((r: any) => r.data.expediente));
  }

  fetchExpediente(id: string) {
    return this.client
      .query({
        query: EXPEDIENTE_DETALLE_QUERY,
        variables: { id },
        fetchPolicy: 'network-only',
      })
      .pipe(map((r: any) => r.data.expediente));
  }

  getReportesExcel() {
    return this.client
      .watchQuery({ query: REPORTES_EXCEL_QUERY })
      .valueChanges.pipe(map((r: any) => r.data.reportesExcel));
  }

  getReporteExcel(id: string) {
    return this.client
      .query({ 
        query: REPORTE_EXCEL_DETALLE_QUERY, 
        variables: { id },
        fetchPolicy: 'network-only'
      })
      .pipe(map((r: any) => r.data.reporteExcel));
  }

  /** Recarga el historial desde red (evita caché vacía tras subir archivos). */
  fetchReportesExcel() {
    return this.client
      .query({
        query: REPORTES_EXCEL_QUERY,
        fetchPolicy: 'network-only',
      })
      .pipe(map((r: any) => r.data.reportesExcel));
  }

  getReportesEstadisticos() {
    return this.client
      .watchQuery({ query: REPORTES_ESTADISTICOS_QUERY })
      .valueChanges.pipe(map((r: any) => r.data.reportesEstadisticos));
  }

  fetchReportesEstadisticos() {
    return this.client
      .query({
        query: REPORTES_ESTADISTICOS_QUERY,
        fetchPolicy: 'network-only',
      })
      .pipe(map((r: any) => r.data.reportesEstadisticos));
  }

  cargarExcel(archivo: File, periodo?: string, usuario?: string) {
    return this.client.mutate({
      mutation: CARGAR_EXCEL_MUTATION,
      variables: { archivo, periodo, usuario },
      refetchQueries: [{ query: REPORTES_EXCEL_QUERY }, { query: DASHBOARD_QUERY }],
    });
  }

  actualizarEstadoCuenta(id: string, estado: string, usuario?: string) {
    return this.client.mutate({
      mutation: ACTUALIZAR_ESTADO_CUENTA_MUTATION,
      variables: { id, estado, usuario },
    });
  }

  exportarCuentas(ids: string[]) {
    return this.client.mutate({
      mutation: EXPORTAR_CUENTAS_MUTATION,
      variables: { ids },
    });
  }

  crearExpediente(input: any) {
    return this.client.mutate({
      mutation: CREAR_EXPEDIENTE_MUTATION,
      variables: { input },
      refetchQueries: [{ query: EXPEDIENTES_QUERY }, { query: DASHBOARD_QUERY }],
      awaitRefetchQueries: true,
    });
  }

  actualizarExpediente(id: string, input: any) {
    return this.client.mutate({
      mutation: ACTUALIZAR_EXPEDIENTE_MUTATION,
      variables: { id, input },
    });
  }

  cerrarExpediente(id: string, observaciones?: string, usuario?: string) {
    return this.client.mutate({
      mutation: CERRAR_EXPEDIENTE_MUTATION,
      variables: { id, observaciones, usuario },
    });
  }

  generarReporte(input: any) {
    return this.client.mutate({
      mutation: GENERAR_REPORTE_MUTATION,
      variables: { input },
      refetchQueries: [{ query: REPORTES_ESTADISTICOS_QUERY }],
    });
  }

  agregarBitacora(expediente_id: string, accion: string, descripcion?: string, usuario?: string) {
    return this.client.mutate({
      mutation: AGREGAR_BITACORA_MUTATION,
      variables: { expediente_id, accion, descripcion, usuario },
    });
  }

  redactarExpedienteIA(expediente_id: string, tipoDocumento: string) {
    return this.client.mutate({
      mutation: REDACTAR_EXPEDIENTE_IA_MUTATION,
      variables: { expediente_id, tipoDocumento },
    });
  }
}

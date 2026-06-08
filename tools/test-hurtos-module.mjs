/**
 * Prueba E2E del módulo ERP Hurtos (mismas operaciones que frontendWeb).
 * Uso: node tools/test-hurtos-module.mjs
 */
import fs from 'fs';
import path from 'path';
import os from 'os';

const HURTOS_URL = process.env.HURTOS_GRAPHQL || 'http://localhost:4000/graphql';
const PROXY_URL = process.env.HURTOS_PROXY || 'http://localhost:4200/graphql/hurtos';
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:4200';

const results = [];

function pass(name, detail = '') {
  results.push({ name, ok: true, detail });
  console.log(`✅ ${name}${detail ? ` — ${detail}` : ''}`);
}

function fail(name, detail = '') {
  results.push({ name, ok: false, detail });
  console.log(`❌ ${name}${detail ? ` — ${detail}` : ''}`);
}

async function gql(url, query, variables = {}) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  });
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error(`HTTP ${res.status}: respuesta no JSON — ${text.slice(0, 200)}`);
  }
  if (json.errors?.length) {
    throw new Error(json.errors.map((e) => e.message).join('; '));
  }
  return json.data;
}

async function uploadExcel(url, filePath) {
  const mutation = `
    mutation CargarReporte($archivo: Upload!, $periodo: String, $usuario: String) {
      cargarReporteExcel(archivo: $archivo, periodo: $periodo, usuario: $usuario) {
        id nombre_archivo estado total_registros registros_sospechosos
      }
    }
  `;
  const operations = JSON.stringify({
    query: mutation,
    variables: { archivo: null, periodo: 'TEST-2026', usuario: 'test-frontendWeb' },
  });
  const map = JSON.stringify({ '0': ['variables.archivo'] });
  const formData = new FormData();
  formData.append('operations', operations);
  formData.append('map', map);
  formData.append('0', new Blob([fs.readFileSync(filePath)]), path.basename(filePath));

  const res = await fetch(url, {
    method: 'POST',
    body: formData,
    headers: { 'Apollo-Require-Preflight': 'true' },
  });
  const json = await res.json();
  if (json.errors?.length) {
    throw new Error(json.errors[0].message);
  }
  return json.data.cargarReporteExcel;
}

function createTestExcel() {
  // Minimal valid xlsx-like test: use node from backend if available, else skip upload
  return null;
}

async function main() {
  console.log('\n=== PRUEBA MÓDULO ERP HURTOS (frontendWeb) ===\n');
  console.log(`Hurtos directo: ${HURTOS_URL}`);
  console.log(`Proxy Angular:  ${PROXY_URL}`);
  console.log(`Frontend:       ${FRONTEND_URL}\n`);

  // 0. Frontend up
  try {
    const res = await fetch(FRONTEND_URL, { redirect: 'manual' });
    if (res.status === 200 || res.status === 304) pass('Frontend Angular (:4200)', `HTTP ${res.status}`);
    else fail('Frontend Angular (:4200)', `HTTP ${res.status}`);
  } catch (e) {
    fail('Frontend Angular (:4200)', e.message);
  }

  // 1. Health
  try {
    const health = await fetch('http://localhost:4000/health').then((r) => r.json());
    if (health.service === 'erp-hurtos') pass('Backend Hurtos health', health.status);
    else fail('Backend Hurtos health', JSON.stringify(health));
  } catch (e) {
    fail('Backend Hurtos health', e.message);
  }

  // 2. dashboardStats (Dashboard home + HurtosGraphqlService.getDashboard)
  let stats;
  try {
    const data = await gql(
      HURTOS_URL,
      `{ dashboardStats {
        total_reportes total_cuentas_sospechosas expedientes_abiertos
        cuentas_por_riesgo { bajo medio alto critico }
        ultimo_reporte { id nombre_archivo estado }
      }}`
    );
    stats = data.dashboardStats;
    pass('Query dashboardStats', `${stats.total_reportes} reportes, ${stats.total_cuentas_sospechosas} cuentas`);
  } catch (e) {
    fail('Query dashboardStats', e.message);
  }

  // 3. reportesExcel (Upload historial)
  let reportes;
  try {
    const data = await gql(HURTOS_URL, `{ reportesExcel { id nombre_archivo estado total_registros } }`);
    reportes = data.reportesExcel;
    pass('Query reportesExcel', `${reportes.length} reportes en historial`);
  } catch (e) {
    fail('Query reportesExcel', e.message);
  }

  // 4. reporteExcel detalle (modal upload)
  if (reportes?.length) {
    try {
      const data = await gql(
        HURTOS_URL,
        `query($id: ID!) { reporteExcel(id: $id) { id nombre_archivo cuentas { id numero_cuenta nivel_riesgo } } }`,
        { id: reportes[0].id }
      );
      pass('Query reporteExcel(id)', `${data.reporteExcel.cuentas?.length ?? 0} cuentas en detalle`);
    } catch (e) {
      fail('Query reporteExcel(id)', e.message);
    }
  } else {
    fail('Query reporteExcel(id)', 'sin reportes para probar');
  }

  // 5. cuentasSospechosas (Cuentas page)
  let cuentaId;
  try {
    const data = await gql(
      HURTOS_URL,
      `query { cuentasSospechosas(pagina: 1, por_pagina: 5) { total data { id numero_cuenta nivel_riesgo estado } } }`
    );
    const c = data.cuentasSospechosas;
    cuentaId = c.data?.[0]?.id;
    pass('Query cuentasSospechosas', `total=${c.total}, página=${c.data?.length ?? 0}`);
  } catch (e) {
    fail('Query cuentasSospechosas', e.message);
  }

  // 6. cuentasConDesequilibrio
  try {
    const data = await gql(HURTOS_URL, `{ cuentasConDesequilibrio { id numero_cuenta desequilibrio_fase } }`);
    pass('Query cuentasConDesequilibrio', `${data.cuentasConDesequilibrio.length} cuentas`);
  } catch (e) {
    fail('Query cuentasConDesequilibrio', e.message);
  }

  // 7. expedientes (Expedientes page)
  let expedienteId;
  try {
    const data = await gql(
      HURTOS_URL,
      `query { expedientes(pagina: 1, por_pagina: 5) { total data { id codigo estado } } }`
    );
    const e = data.expedientes;
    expedienteId = e.data?.[0]?.id;
    pass('Query expedientes', `total=${e.total}, página=${e.data?.length ?? 0}`);
  } catch (e) {
    fail('Query expedientes', e.message);
  }

  // 8. expediente detalle
  if (expedienteId) {
    try {
      const data = await gql(
        HURTOS_URL,
        `query($id: ID!) { expediente(id: $id) { id codigo bitacora { id accion } cuenta { numero_cuenta } } }`,
        { id: expedienteId }
      );
      pass('Query expediente(id)', `bitácora=${data.expediente.bitacora?.length ?? 0} entradas`);
    } catch (e) {
      fail('Query expediente(id)', e.message);
    }
  } else {
    pass('Query expediente(id)', 'omitido — no hay expedientes (OK si BD vacía)');
  }

  // 9. reportesEstadisticos
  try {
    const data = await gql(HURTOS_URL, `{ reportesEstadisticos { id tipo periodo_inicio periodo_fin } }`);
    pass('Query reportesEstadisticos', `${data.reportesEstadisticos.length} reportes`);
  } catch (e) {
    fail('Query reportesEstadisticos', e.message);
  }

  // 10. Proxy /graphql/hurtos (queries vía ng serve)
  try {
    const data = await gql(PROXY_URL, `{ dashboardStats { total_reportes } }`);
    pass('Proxy Angular /graphql/hurtos', `total_reportes=${data.dashboardStats.total_reportes}`);
  } catch (e) {
    fail('Proxy Angular /graphql/hurtos', e.message);
  }

  // 11. Upload multipart (misma URL que environment.hurtosGraphql — directo :4000)
  const excelCandidates = [
    path.join(os.tmpdir(), 'test_hurtos.xlsx'),
    'C:\\Users\\Public\\DESCARGARS_0_1\\ReporteMedidores\\ReporteMedidores.xlsx',
  ];
  const excelPath = excelCandidates.find((p) => fs.existsSync(p));
  if (excelPath) {
    try {
      const r = await uploadExcel(HURTOS_URL, excelPath);
      pass('Mutation cargarReporteExcel (upload directo)', `id=${String(r.id).slice(0, 8)}… estado=${r.estado}`);
    } catch (e) {
      fail('Mutation cargarReporteExcel (upload directo)', e.message);
    }
  } else {
    // Crear Excel mínimo vía backend node
    try {
      const { execSync } = await import('child_process');
      const backendDir = path.resolve('..', 'backend');
      const tmp = path.join(os.tmpdir(), `hurtos_test_${Date.now()}.xlsx`);
      execSync(
        `node -e "const XLSX=require('xlsx');const p='${tmp.replace(/\\/g, '\\\\')}';const r=[{numero_cuenta:'9999',nombre_cliente:'Prueba',direccion:'X',sector:'N',circuito:'C1',consumo_promedio:100,consumo_actual:300,variacion_porcentual:200,desequilibrio_fase:'SI',factor_desequilibrio:0.9,nivel_riesgo:'ALTO'}];const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(r),'D');XLSX.writeFile(wb,p);console.log(p);"`,
        { cwd: backendDir, stdio: 'pipe' }
      );
      const r = await uploadExcel(HURTOS_URL, tmp);
      pass('Mutation cargarReporteExcel (upload directo)', `id=${String(r.id).slice(0, 8)}… estado=${r.estado}`);
      fs.unlinkSync(tmp);
    } catch (e) {
      fail('Mutation cargarReporteExcel (upload directo)', e.message);
    }
  }

  // 12. actualizarEstadoCuenta (si hay cuenta)
  if (cuentaId) {
    try {
      const data = await gql(
        HURTOS_URL,
        `mutation($id: ID!, $estado: EstadoCuenta!) {
          actualizarEstadoCuenta(id: $id, estado: $estado, usuario: "test") { id estado }
        }`,
        { id: cuentaId, estado: 'PENDIENTE' }
      );
      pass('Mutation actualizarEstadoCuenta', `estado=${data.actualizarEstadoCuenta.estado}`);
    } catch (e) {
      fail('Mutation actualizarEstadoCuenta', e.message);
    }
  }

  // Resumen
  const ok = results.filter((r) => r.ok).length;
  const total = results.length;
  console.log(`\n=== RESULTADO: ${ok}/${total} pruebas OK ===\n`);
  if (ok < total) {
    console.log('Fallos:');
    results.filter((r) => !r.ok).forEach((r) => console.log(`  - ${r.name}: ${r.detail}`));
    process.exit(1);
  }
}

main().catch((e) => {
  console.error('Error fatal:', e);
  process.exit(1);
});

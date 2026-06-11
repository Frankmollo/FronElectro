export const environment = {
  production: false,
  /** ms-gestion-empresarial — arrancar con PORT=4001 (sin cambiar código del backend) */
  empresarialGraphql: '/graphql/empresarial',
  /** backend ERP Hurtos — vía proxy dev (misma origin que :4200, evita CORS) */
  hurtosGraphql: '/graphql/hurtos',
  /** ms-documental-dms — REST vía proxy dev → :8081 (evita conflicto con PHP en :8080) */
  dmsApiBase: '/api/dms',
  dmsApiKey: '',
  exportsBase: '/exports',
  iaUrl: 'http://localhost:8501',
};

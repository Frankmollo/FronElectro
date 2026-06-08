import { Routes } from '@angular/router';
import { authGuard } from './core/auth.guard';
import { adminGuard } from './core/admin.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'dashboard',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/dashboard/dashboard/dashboard.component').then((m) => m.DashboardComponent),
    children: [
      {
        path: 'clientes',
        loadComponent: () =>
          import('./features/clientes/clientes/clientes.component').then((m) => m.ClientesComponent),
      },
      {
        path: 'clientes/:id',
        loadComponent: () =>
          import('./features/clientes/cliente-detalle/cliente-detalle.component').then(
            (m) => m.ClienteDetalleComponent
          ),
      },
      {
        path: 'medidores',
        loadComponent: () =>
          import('./features/medidores/medidores/medidores.component').then((m) => m.MedidoresComponent),
      },
      {
        path: 'documentos',
        loadComponent: () =>
          import('./features/documentos/documentos-layout.component').then((m) => m.DocumentosLayoutComponent),
        children: [
          {
            path: '',
            loadComponent: () =>
              import('./features/documentos/documentos-list.component').then((m) => m.DocumentosListComponent),
          },
          {
            path: 'subir',
            loadComponent: () =>
              import('./features/documentos/documento-subir.component').then((m) => m.DocumentoSubirComponent),
          },
          {
            path: ':id',
            loadComponent: () =>
              import('./features/documentos/documento-detalle.component').then((m) => m.DocumentoDetalleComponent),
          },
        ],
      },
      {
        path: 'usuarios',
        canActivate: [adminGuard],
        loadComponent: () =>
          import('./features/administracion/usuarios/usuarios.component').then((m) => m.UsuariosComponent),
      },
      {
        path: 'fraude',
        loadComponent: () =>
          import('./features/fraude/fraude-layout.component').then((m) => m.FraudeLayoutComponent),
        children: [
          {
            path: 'upload',
            loadComponent: () =>
              import('./features/fraude/upload/upload.component').then((m) => m.UploadComponent),
          },
          {
            path: 'cuentas',
            loadComponent: () =>
              import('./features/fraude/cuentas/cuentas.component').then((m) => m.CuentasComponent),
          },
          {
            path: 'expedientes',
            loadComponent: () =>
              import('./features/fraude/expedientes/expedientes.component').then((m) => m.ExpedientesComponent),
          },
          {
            path: 'expedientes/:id',
            loadComponent: () =>
              import('./features/fraude/expedientes/expediente-detalle.component').then(
                (m) => m.ExpedienteDetalleComponent
              ),
          },
          {
            path: 'reportes',
            loadComponent: () =>
              import('./features/fraude/reportes/reportes.component').then((m) => m.ReportesComponent),
          },
          { path: '', redirectTo: 'cuentas', pathMatch: 'full' },
        ],
      },
    ],
  },
  { path: '**', redirectTo: 'login' },
];

import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SidebarComponent } from '../../../shared/sidebar/sidebar.component';
import { NavbarComponent } from '../../../shared/navbar/navbar.component';
import { RouterModule, Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { Apollo, gql } from 'apollo-angular';
import { HurtosGraphqlService } from '../../../core/hurtos-graphql.service';
import { DmsService } from '../../../core/dms.service';
import { LayoutService } from '../../../core/layout.service';
import { Subscription } from 'rxjs';
import { ChatIaComponent } from '../../../shared/chat-ia/chat-ia.component';

const GET_STATS = gql`
  query GetDashboardStats {
    dashboardStats {
      totalClientes
      totalMedidores
      medidoresActivos
      totalUsuarios
    }
  }
`;

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, SidebarComponent, NavbarComponent, RouterModule, ChatIaComponent],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent implements OnInit, OnDestroy {
  isDashboardHome = false;
  sidebarOpen = typeof window !== 'undefined' && window.innerWidth >= 992;
  private resizeHandler = () => this.layout.syncWithViewport();

  activeModule: 'empresarial' | 'documental' | 'fraude' = 'empresarial';

  readonly modules = [
    {
      id: 'empresarial' as const,
      label: 'Gestión Empresarial',
      short: 'Empresarial',
      icon: 'fa-building',
      route: '/dashboard/clientes',
      desc: 'Clientes, medidores y analistas',
    },
    {
      id: 'documental' as const,
      label: 'Gestión Documental',
      short: 'Documentos',
      icon: 'fa-folder-tree',
      route: '/dashboard/documentos',
      desc: 'Archivos, subidas y auditoría',
    },
    {
      id: 'fraude' as const,
      label: 'Fraude y Hurtos',
      short: 'Fraude',
      icon: 'fa-triangle-exclamation',
      route: '/dashboard/fraude/cuentas',
      desc: 'Cuentas sospechosas y expedientes',
    },
  ];

  stats = {
    totalClientes: 0,
    totalMedidores: 0,
    medidoresActivos: 0,
    totalUsuarios: 0
  };

  dmsTotalDocumentos = 0;
  loadingDms = true;

  loading = true;
  loadingFraude = true;
  fraudeStats = {
    cuentasAnalizadas: 0,
    sospechosos: 0,
    expedientes: 0,
    energiaDesviadaKwh: 0,
    montoRecuperar: 0,
    reportesProcesados: 0,
  };
  fraudeOffline = false;

  private routerSub!: Subscription;
  private layoutSub!: Subscription;

  constructor(
    private router: Router,
    private apollo: Apollo,
    private hurtosGql: HurtosGraphqlService,
    private dms: DmsService,
    public layout: LayoutService
  ) {
    this.routerSub = this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe((event: any) => {
      this.isDashboardHome = event.urlAfterRedirects === '/dashboard' || event.urlAfterRedirects === '/dashboard/';
    });
  }

  ngOnInit() {
    this.isDashboardHome = this.router.url === '/dashboard' || this.router.url === '/dashboard/';

    this.layoutSub = this.layout.sidebarOpen$.subscribe((open) => (this.sidebarOpen = open));
    window.addEventListener('resize', this.resizeHandler);

    this.apollo.watchQuery({
      query: GET_STATS,
      fetchPolicy: 'network-only'
    }).valueChanges.subscribe({
      next: (res: any) => {
        this.stats = res.data.dashboardStats;
        this.loading = false;
      },
      error: (err) => {
        console.error('Error fetching stats', err);
        this.loading = false;
      }
    });

    this.dms.listDocuments(0, 1).subscribe({
      next: (res) => {
        this.dmsTotalDocumentos = res.totalElements;
        this.loadingDms = false;
      },
      error: () => {
        this.loadingDms = false;
      },
    });

    this.loadFraudeStats();
  }

  loadFraudeStats() {
    this.loadingFraude = true;
    this.fraudeOffline = false;
    this.hurtosGql.getDashboard().subscribe({
      next: (data) => {
        if (!data) {
          this.fraudeOffline = true;
          this.loadingFraude = false;
          return;
        }
        this.fraudeStats = {
          cuentasAnalizadas: data.total_registros_analizados ?? 0,
          sospechosos: data.total_sospechosos_detectados ?? 0,
          expedientes: data.total_expedientes ?? 0,
          energiaDesviadaKwh: data.energia_desviada_kwh ?? 0,
          montoRecuperar: data.monto_recuperado ?? 0,
          reportesProcesados: data.total_reportes ?? 0,
        };
        this.loadingFraude = false;
      },
      error: () => {
        this.fraudeOffline = true;
        this.loadingFraude = false;
      },
    });
  }

  setModule(id: 'empresarial' | 'documental' | 'fraude') {
    const mod = this.modules.find((m) => m.id === id);
    if (this.activeModule === id) {
      if (mod) this.router.navigateByUrl(mod.route);
      return;
    }
    this.activeModule = id;
  }

  goToModule(route: string) {
    this.router.navigateByUrl(route);
  }

  ngOnDestroy() {
    if (this.routerSub) this.routerSub.unsubscribe();
    if (this.layoutSub) this.layoutSub.unsubscribe();
    window.removeEventListener('resize', this.resizeHandler);
  }
}

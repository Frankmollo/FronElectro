import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../core/auth.service';
import { LayoutService } from '../../core/layout.service';
import { GlobalSearchService, GlobalSearchResult } from '../../core/global-search.service';
import { Subscription, Subject, of } from 'rxjs';
import { debounceTime, distinctUntilChanged, switchMap, catchError } from 'rxjs/operators';
import { Router } from '@angular/router';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.css']
})
export class NavbarComponent implements OnInit, OnDestroy {
  userName = 'Usuario';
  userRole = '';
  menuOpen = false;
  
  // Búsqueda Global
  searchQuery = new Subject<string>();
  searchResults: GlobalSearchResult[] = [];
  isSearching = false;
  showDropdown = false;

  private sub?: Subscription;
  private searchSub?: Subscription;

  constructor(
    private authService: AuthService,
    public layout: LayoutService,
    private searchService: GlobalSearchService,
    private router: Router
  ) {}

  ngOnInit() {
    const user = this.authService.getCurrentUser();
    if (user) {
      this.userName = user.nombre;
      this.userRole = user.rol === 'maestro' ? 'Maestro' : 'Analista';
    }
    this.menuOpen = this.layout.isSidebarOpen();
    this.sub = this.layout.sidebarOpen$.subscribe((open) => (this.menuOpen = open));

    // Configurar el buscador reactivo
    this.searchSub = this.searchQuery.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      switchMap(term => {
        if (!term || term.length < 2) {
          this.searchResults = [];
          this.showDropdown = false;
          this.isSearching = false;
          return of([]);
        }
        this.isSearching = true;
        this.showDropdown = true;
        return this.searchService.search(term).pipe(
          catchError(() => of([]))
        );
      })
    ).subscribe(results => {
      this.searchResults = results;
      this.isSearching = false;
    });
  }

  onSearchInput(event: any) {
    const term = event.target.value;
    this.searchQuery.next(term);
  }

  // Modal State
  showDetailsModal = false;
  detailsType: 'expediente' | 'documentos' = 'expediente';
  selectedDetails: any = null;
  selectedTitle = '';

  closeDropdown() {
    setTimeout(() => { this.showDropdown = false; }, 200); // Retraso para permitir hacer clic
  }

  goToDocumentos(meterId: string) {
    this.searchService.getDocumentos(meterId).subscribe(res => {
      this.selectedDetails = res;
      this.detailsType = 'documentos';
      this.selectedTitle = `Documentos (${meterId})`;
      this.showDetailsModal = true;
      this.showDropdown = false;
    });
  }

  goToExpediente(expId: string) {
    this.searchService.getExpediente(expId).subscribe(res => {
      this.selectedDetails = res;
      this.detailsType = 'expediente';
      this.selectedTitle = `Detalle de Expediente`;
      this.showDetailsModal = true;
      this.showDropdown = false;
    });
  }

  closeModal() {
    this.showDetailsModal = false;
    this.selectedDetails = null;
  }

  ngOnDestroy() {
    this.sub?.unsubscribe();
    this.searchSub?.unsubscribe();
  }
}
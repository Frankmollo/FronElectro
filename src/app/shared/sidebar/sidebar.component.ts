import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NavigationEnd, Router, RouterModule } from '@angular/router';
import { filter, Subscription } from 'rxjs';
import { AuthService } from '../../core/auth.service';
import { LayoutService } from '../../core/layout.service';
import { environment } from '../../../environments/environment';import { GlobalSearchService } from '../../core/global-search.service';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.css']
})
export class SidebarComponent implements OnInit, OnDestroy {
  userRole = '';
  iaUrl = environment.iaUrl;
  sidebarOpen = typeof window !== 'undefined' && window.innerWidth >= 992;
  private subs = new Subscription();

  constructor(
    private router: Router,
    private authService: AuthService,
    public layout: LayoutService,
    private globalSearch: GlobalSearchService
  ) {}

  openChat(event: Event) {
    event.preventDefault();
    this.globalSearch.openChat();
    if (!this.layout.isDesktopViewport()) {
      this.layout.closeSidebar();
    }
  }

  ngOnInit() {
    const user = this.authService.getCurrentUser();
    if (user) {
      this.userRole = user.rol;
    }

    this.subs.add(
      this.layout.sidebarOpen$.subscribe((open) => (this.sidebarOpen = open))
    );
    this.subs.add(
      this.router.events
        .pipe(filter((e) => e instanceof NavigationEnd))
        .subscribe(() => {
          if (!this.layout.isDesktopViewport()) {
            this.layout.closeSidebar();
          }
        })
    );
  }

  ngOnDestroy() {
    this.subs.unsubscribe();
  }

  logout() {
    this.authService.logout();
  }
}

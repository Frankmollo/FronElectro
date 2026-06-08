import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

const DESKTOP_BREAKPOINT = 992;

@Injectable({ providedIn: 'root' })
export class LayoutService {
  private readonly sidebarOpenSubject = new BehaviorSubject(this.defaultSidebarOpen());
  readonly sidebarOpen$ = this.sidebarOpenSubject.asObservable();

  toggleSidebar(): void {
    this.sidebarOpenSubject.next(!this.sidebarOpenSubject.value);
  }

  openSidebar(): void {
    this.sidebarOpenSubject.next(true);
  }

  closeSidebar(): void {
    this.sidebarOpenSubject.next(false);
  }

  isSidebarOpen(): boolean {
    return this.sidebarOpenSubject.value;
  }

  isDesktopViewport(): boolean {
    return typeof window !== 'undefined' && window.innerWidth >= DESKTOP_BREAKPOINT;
  }

  /** Al redimensionar: en móvil cerrar overlay; en desktop opcionalmente abrir */
  syncWithViewport(): void {
    if (!this.isDesktopViewport()) {
      this.closeSidebar();
    }
  }

  private defaultSidebarOpen(): boolean {
    if (typeof window === 'undefined') {
      return true;
    }
    return window.innerWidth >= DESKTOP_BREAKPOINT;
  }
}

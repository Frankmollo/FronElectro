import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, forkJoin, of, Subject } from 'rxjs';
import { map, catchError, switchMap } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';

export interface GlobalSearchResult {
  clienteNombre: string;
  clienteCedula: string;
  medidorCodigo: string;
  tieneExpediente: boolean;
  expedienteId?: string;
  documentosCount: number;
}

@Injectable({
  providedIn: 'root'
})
export class GlobalSearchService {

  public toggleChat$ = new Subject<void>();

  constructor(private http: HttpClient, private authService: AuthService) {}

  openChat() {
    this.toggleChat$.next();
  }

  private getAuthHeaders() {
    const token = this.authService.getToken();
    return new HttpHeaders({
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    });
  }

  // 1. Busca en Empresarial (Clientes y sus Medidores)
  // 2. Por cada Medidor, busca si hay expediente en Hurtos
  // 3. Por cada Medidor, busca si hay documentos en DMS
  search(term: string): Observable<GlobalSearchResult[]> {
    if (!term || term.trim().length === 0) {
      return of([]);
    }

    const query = `
      query BuscarGlobal($termino: String!) {
        buscarGlobal(termino: $termino) {
          nombre
          cedula
          medidores {
            codigo
          }
        }
      }
    `;

    return this.http.post<any>(
      environment.empresarialGraphql,
      { query, variables: { termino: term } },
      { headers: this.getAuthHeaders() }
    ).pipe(
      map(res => res.data?.buscarGlobal || []),
      switchMap((clientes: any[]) => {
        if (clientes.length === 0) return of([]);

        // Aplanar los clientes y medidores en un array de "targets"
        const targets: { nombre: string, cedula: string, medidor: string }[] = [];
        clientes.forEach(c => {
          if (c.medidores && c.medidores.length > 0) {
            c.medidores.forEach((m: any) => {
              targets.push({ nombre: c.nombre, cedula: c.cedula, medidor: m.codigo });
            });
          } else {
            // Si el cliente no tiene medidor asignado, lo listamos igual con medidor "N/A"
            targets.push({ nombre: c.nombre, cedula: c.cedula, medidor: 'N/A' });
          }
        });

        // Limitar a máximo 5 resultados para no sobrecargar
        const limitedTargets = targets.slice(0, 5);

        // Disparar las consultas paralelas para Hurtos y DMS
        const observables = limitedTargets.map(t => {
          return forkJoin({
            expediente: this.checkExpediente(t.medidor),
            documentos: this.checkDocumentos(t.medidor)
          }).pipe(
            map(res => ({
              clienteNombre: t.nombre,
              clienteCedula: t.cedula,
              medidorCodigo: t.medidor,
              tieneExpediente: res.expediente.tiene,
              expedienteId: res.expediente.id,
              documentosCount: res.documentos
            }))
          );
        });

        return forkJoin(observables);
      }),
      catchError(err => {
        console.error('Error en búsqueda global:', err);
        return of([]);
      })
    );
  }

  // Verifica si el medidor tiene un expediente en ERP Hurtos
  private checkExpediente(medidorCodigo: string): Observable<{ tiene: boolean, id?: string }> {
    if (medidorCodigo === 'N/A') return of({ tiene: false });
    
    const query = `
      query Expedientes($filtro: FiltroExpedientes) {
        expedientes(filtro: $filtro, pagina: 1, por_pagina: 1) {
          data {
            id
          }
        }
      }
    `;

    return this.http.post<any>(
      environment.hurtosGraphql,
      { query, variables: { filtro: { busqueda: medidorCodigo } } },
      { headers: this.getAuthHeaders() }
    ).pipe(
      map(res => {
        const data = res.data?.expedientes?.data;
        if (data && data.length > 0) {
          return { tiene: true, id: data[0].id };
        }
        return { tiene: false };
      }),
      catchError(() => of({ tiene: false }))
    );
  }

  // Verifica si el medidor tiene documentos subidos en DMS
  private checkDocumentos(medidorCodigo: string): Observable<number> {
    if (medidorCodigo === 'N/A') return of(0);

    const currentUser = this.authService.getCurrentUser();
    const headers = new HttpHeaders({
      'X-User-Id': currentUser ? currentUser.id.toString() : '1'
    });

    return this.http.get<any>(`${environment.dmsApiBase}/documents?meterId=${medidorCodigo}`, { headers }).pipe(
      map(res => {
        return res.totalElements || res.content?.length || 0;
      }),
      catchError(() => of(0))
    );
  }

  // Obtiene el detalle completo de un Expediente
  getExpediente(id: string): Observable<any> {
    const query = `
      query Expediente($id: ID!) {
        expediente(id: $id) {
          codigo
          estado
          prioridad
          tipo_irregularidad
          fecha_apertura
          observaciones
          tecnico_asignado
          energia_sustraida_kwh
          monto_recuperar
        }
      }
    `;
    return this.http.post<any>(
      environment.hurtosGraphql,
      { query, variables: { id } },
      { headers: this.getAuthHeaders() }
    ).pipe(
      map(res => res.data?.expediente),
      catchError(() => of(null))
    );
  }

  // Obtiene la lista de documentos de un Medidor
  getDocumentos(meterId: string): Observable<any[]> {
    const currentUser = this.authService.getCurrentUser();
    const headers = new HttpHeaders({
      'X-User-Id': currentUser ? currentUser.id.toString() : '1'
    });
    return this.http.get<any>(`${environment.dmsApiBase}/documents?meterId=${meterId}`, { headers }).pipe(
      map(res => res.content || []),
      catchError(() => of([]))
    );
  }

  // Búsqueda con Lenguaje Natural (Gemini AI)
  preguntarCopiloto(pregunta: string): Observable<string> {
    if (!pregunta || pregunta.trim().length === 0) {
      return of('');
    }

    const query = `
      query BuscarConIA($pregunta: String!) {
        buscarConIA(pregunta: $pregunta)
      }
    `;

    return this.http.post<any>(
      environment.empresarialGraphql,
      { query, variables: { pregunta } },
      { headers: this.getAuthHeaders() }
    ).pipe(
      map(res => {
        if (res.errors) {
          throw new Error(res.errors[0].message);
        }
        return res.data?.buscarConIA || '';
      }),
      catchError(err => {
        console.error('Error en Copiloto IA:', err);
        return of('Hubo un error al conectar con el servidor de Inteligencia Artificial.');
      })
    );
  }
}

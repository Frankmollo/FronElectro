import { Injectable } from '@angular/core';
import { Apollo, gql } from 'apollo-angular';
import { BehaviorSubject, tap } from 'rxjs';
import { Router } from '@angular/router';
import { hurtosApollo } from './graphql.provider';

const LOGIN_MUTATION = gql`
  mutation Login($correo: String!, $password: String!) {
    login(correo: $correo, password: $password) {
      token
      usuario {
        id
        nombre
        rol
      }
    }
  }
`;

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private currentUserSubject = new BehaviorSubject<any>(null);
  public currentUser$ = this.currentUserSubject.asObservable();

  constructor(private apollo: Apollo, private router: Router) {
    // Restaurar sesión si hay token
    const token = localStorage.getItem('erp_token');
    const user = localStorage.getItem('erp_user');
    if (token && user) {
      this.currentUserSubject.next(JSON.parse(user));
    }
  }

  login(correo: string, password: string) {
    return this.apollo.mutate({
      mutation: LOGIN_MUTATION,
      variables: { correo, password }
    }).pipe(
      tap((result: any) => {
        const { token, usuario } = result.data.login;
        localStorage.setItem('erp_token', token);
        localStorage.setItem('erp_user', JSON.stringify(usuario));
        this.currentUserSubject.next(usuario);
      })
    );
  }

  logout() {
    localStorage.removeItem('erp_token');
    localStorage.removeItem('erp_user');
    this.currentUserSubject.next(null);
    this.apollo.client.resetStore();
    hurtosApollo(this.apollo).client.resetStore();
    this.router.navigate(['/login']);
  }

  isAuthenticated(): boolean {
    return !!localStorage.getItem('erp_token');
  }

  getToken(): string | null {
    return localStorage.getItem('erp_token');
  }

  getCurrentUser() {
    return this.currentUserSubject.value;
  }
}

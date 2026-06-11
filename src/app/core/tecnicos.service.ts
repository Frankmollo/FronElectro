import { Injectable } from '@angular/core';
import { Apollo, gql } from 'apollo-angular';
import { map, Observable } from 'rxjs';

export type TecnicoUsuario = {
  id: string;
  nombre: string;
  correo: string;
  rol: string;
};

const TECNICOS_QUERY = gql`
  query TecnicosCampo {
    usuariosAdministrativos {
      id
      nombre
      correo
      rol
    }
  }
`;

@Injectable({ providedIn: 'root' })
export class TecnicosService {
  constructor(private apollo: Apollo) {}

  listarTecnicos(): Observable<TecnicoUsuario[]> {
    return this.apollo
      .query<{ usuariosAdministrativos: TecnicoUsuario[] }>({
        query: TECNICOS_QUERY,
        fetchPolicy: 'network-only',
      })
      .pipe(
        map((res) =>
          (res.data?.usuariosAdministrativos ?? [])
            .filter((u) => u.rol === 'tecnico')
            .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
        )
      );
  }
}

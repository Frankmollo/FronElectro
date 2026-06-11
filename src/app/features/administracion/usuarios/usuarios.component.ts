import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Apollo, gql } from 'apollo-angular';

const GET_DATOS_USUARIOS = gql`
  query GetDatosUsuarios {
    usuariosAdministrativos {
      id
      nombre
      correo
      rol
      distritos {
        id
        nombre
      }
    }
    distritos {
      id
      nombre
    }
  }
`;

const CREAR_USUARIO = gql`
  mutation CrearUsuarioAdministrativo($nombre: String!, $correo: String!, $password: String!, $rol: String!) {
    crearUsuarioAdministrativo(nombre: $nombre, correo: $correo, password: $password, rol: $rol) {
      id
      nombre
      correo
      rol
      distritos {
        id
        nombre
      }
    }
  }
`;

const ASIGNAR_DISTRITO = gql`
  mutation AsignarRolDistrito($usuarioId: Int!, $distritoId: Int!) {
    asignarRolDistrito(usuarioId: $usuarioId, distritoId: $distritoId) {
      id
      distritos {
        id
        nombre
      }
    }
  }
`;

@Component({
  selector: 'app-usuarios',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './usuarios.component.html',
  styleUrls: ['./usuarios.component.css']
})
export class UsuariosComponent implements OnInit {
  usuarios: any[] = [];
  distritos: any[] = [];
  loading = true;
  error: any;

  selectedDistrito: { [key: string]: string } = {};

  // Formulario nuevo usuario
  showModal = false;
  newUser = { nombre: '', correo: '', password: '', rol: 'analista' as 'analista' | 'tecnico' };

  constructor(private apollo: Apollo) {}

  ngOnInit(): void {
    this.cargarDatos();
  }

  cargarDatos() {
    this.apollo.watchQuery({
      query: GET_DATOS_USUARIOS,
      fetchPolicy: 'network-only'
    }).valueChanges.subscribe({
      next: (res: any) => {
        this.usuarios = res.data?.usuariosAdministrativos;
        this.distritos = res.data?.distritos;
        this.loading = res.loading;
      },
      error: (err) => {
        console.error('Error cargando usuarios y distritos', err);
        this.loading = false;
      }
    });
  }

  abrirModal() {
    this.showModal = true;
  }

  cerrarModal() {
    this.showModal = false;
    this.newUser = { nombre: '', correo: '', password: '', rol: 'analista' };
  }

  crearUsuario() {
    if (!this.newUser.nombre || !this.newUser.correo || !this.newUser.password) return;

    this.apollo.mutate({
      mutation: CREAR_USUARIO,
      variables: this.newUser,
      refetchQueries: [{ query: GET_DATOS_USUARIOS }]
    }).subscribe({
      next: () => {
        alert('Usuario creado exitosamente');
        this.cerrarModal();
      },
      error: (err) => {
        console.error('Error creando usuario', err);
        alert('Hubo un error al crear el usuario');
      }
    });
  }

  asignarDistrito(usuarioId: string) {
    const distritoId = this.selectedDistrito[usuarioId];
    if (!distritoId) return;

    this.apollo.mutate({
      mutation: ASIGNAR_DISTRITO,
      variables: {
        usuarioId: parseInt(usuarioId, 10),
        distritoId: parseInt(distritoId, 10)
      }
    }).subscribe({
      next: (res) => {
        // Refrescar lista para ver los cambios
        this.cargarDatos();
      },
      error: (err) => {
        console.error('Error asignando distrito', err);
        alert('Ocurrió un error al asignar el distrito');
      }
    });
  }
}

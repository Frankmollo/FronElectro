import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { Apollo, gql } from 'apollo-angular';

const GET_CLIENTE = gql`
  query GetCliente($id: ID!) {
    cliente(id: $id) {
      id
      nombre
      cedula
      direccion
      medidores {
        id
        codigo
        tipo
        estado
      }
    }
  }
`;

@Component({
  selector: 'app-cliente-detalle',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './cliente-detalle.component.html',
  styleUrls: ['./cliente-detalle.component.css']
})
export class ClienteDetalleComponent implements OnInit {
  cliente: any = null;
  loading = true;

  constructor(private route: ActivatedRoute, private apollo: Apollo) {}

  ngOnInit() {
    this.route.paramMap.subscribe(params => {
      const id = params.get('id');
      if (id) {
        this.loadCliente(id);
      }
    });
  }

  loadCliente(id: string) {
    this.apollo.watchQuery({
      query: GET_CLIENTE,
      variables: { id }
    }).valueChanges.subscribe({
      next: (res: any) => {
        this.cliente = res.data.cliente;
        this.loading = res.loading;
      },
      error: (err) => {
        console.error('Error cargando cliente', err);
        this.loading = false;
      }
    });
  }
}

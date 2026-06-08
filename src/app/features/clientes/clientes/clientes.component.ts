import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Apollo, gql } from 'apollo-angular';

const GET_CLIENTES = gql`
  query GetClientes {
    clientes {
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
  selector: 'app-clientes',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './clientes.component.html',
  styleUrls: ['./clientes.component.css']
})
export class ClientesComponent implements OnInit {
  clientes: any[] = [];
  loading = true;
  error: any;

  constructor(private apollo: Apollo) {}

  ngOnInit(): void {
    this.apollo.watchQuery({
      query: GET_CLIENTES
    }).valueChanges.subscribe((result: any) => {
      this.clientes = result.data?.clientes;
      this.loading = result.loading;
      this.error = result.error;
    });
  }
}

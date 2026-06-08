import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Apollo, gql } from 'apollo-angular';

const GET_MEDIDORES = gql`
  query GetMedidores {
    medidores {
      id
      codigo
      tipo
      estado
      cliente {
        id
        nombre
      }
    }
  }
`;

@Component({
  selector: 'app-medidores',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './medidores.component.html',
  styleUrls: ['./medidores.component.css']
})
export class MedidoresComponent implements OnInit {
  medidores: any[] = [];
  loading = true;

  constructor(private apollo: Apollo) {}

  ngOnInit() {
    this.apollo.watchQuery({
      query: GET_MEDIDORES
    }).valueChanges.subscribe({
      next: (res: any) => {
        this.medidores = res.data.medidores;
        this.loading = res.loading;
      },
      error: (err) => {
        console.error('Error fetching medidores', err);
        this.loading = false;
      }
    });
  }
}

import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-documentos-layout',
  standalone: true,
  imports: [RouterOutlet],
  template: `<div class="documentos-scope"><router-outlet /></div>`,
  styles: [`:host { display: block; } .documentos-scope { padding: 0; }`],
})
export class DocumentosLayoutComponent {}

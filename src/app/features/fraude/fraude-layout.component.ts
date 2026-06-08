import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-fraude-layout',
  standalone: true,
  imports: [RouterOutlet],
  template: `<div class="fraude-scope"><router-outlet /></div>`,
  styles: [`:host { display: block; } .fraude-scope { padding: 0; }`],
})
export class FraudeLayoutComponent {}

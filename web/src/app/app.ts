import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';

import { MenuUsuario } from './shared/menu-usuario';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, MenuUsuario],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {}

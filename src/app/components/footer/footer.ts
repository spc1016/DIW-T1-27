import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NavegacionService } from '../../navegacion-service';

@Component({
  selector: 'app-footer',
  imports: [RouterLink],
  templateUrl: './footer.html',
  styleUrl: './footer.scss',
})
export class Footer {
  private readonly navegacionService = inject(NavegacionService);

  protected readonly enlacesPrincipales = computed(() =>
    this.navegacionService.obtenerTodas('principal'),
  );
}

import { Injectable } from '@angular/core';

// Las API usan Basic Auth: las credenciales viven solo en memoria y se pierden al recargar.
@Injectable({ providedIn: 'root' })
export class Credenciales {
  basic = '';
  clave = '';
  usar(correo: string, clave: string) {
    const bytes = new TextEncoder().encode(`${correo}:${clave}`);
    this.basic = 'Basic ' + btoa(String.fromCharCode(...bytes));
    this.clave = clave;
  }
  borrar() {
    this.basic = '';
    this.clave = '';
  }
}

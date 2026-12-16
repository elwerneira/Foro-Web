import { Injectable } from '@angular/core';

// Las API usan Basic Auth: se guardan en sessionStorage para resistir una recarga; se borran al salir o cerrar la pestaña.
@Injectable({ providedIn: 'root' })
export class Credenciales {
  basic = '';
  clave = '';
  constructor() {
    const guardadas = sessionStorage.getItem('credenciales');
    if (guardadas) {
      const [correo, clave] = JSON.parse(guardadas);
      this.usar(correo, clave);
    }
  }
  usar(correo: string, clave: string) {
    const bytes = new TextEncoder().encode(`${correo}:${clave}`);
    this.basic = 'Basic ' + btoa(String.fromCharCode(...bytes));
    this.clave = clave;
    sessionStorage.setItem('credenciales', JSON.stringify([correo, clave]));
  }
  borrar() {
    sessionStorage.clear();
    this.basic = '';
    this.clave = '';
  }
}

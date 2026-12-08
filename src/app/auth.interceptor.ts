import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Credenciales } from './credenciales';

export const autenticacion: HttpInterceptorFn = (peticion, siguiente) => {
  const basic = inject(Credenciales).basic;
  return siguiente(
    peticion.clone({
      // Evita la ventana de usuario y clave del navegador ante un 401.
      credentials: 'omit',
      setHeaders: basic ? { Authorization: basic } : {},
    }),
  );
};

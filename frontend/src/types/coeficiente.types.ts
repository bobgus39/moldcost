export type CategoriaCoeficiente =
  | 'maquinaria'
  | 'mano_de_obra'
  | 'molde'
  | 'inyeccion'
  | 'overhead';

export interface Coeficiente {
  id: number;
  clave: string;
  nombre: string;
  descripcion: string;
  categoria: CategoriaCoeficiente;
  valor: number;
  unidad: string;
  fuente: string;
  fecha_actualizacion: string;
}

export interface HistorialCoeficiente {
  id: number;
  coeficiente_id: number;
  valor_anterior: number;
  valor_nuevo: number;
  fecha_cambio: string;
  motivo: string;
  fuente_nueva: string;
}

export interface ActualizarCoeficienteDto {
  valor: number;
  fuente: string;
  motivo: string;
}

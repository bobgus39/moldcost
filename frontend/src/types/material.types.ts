export interface MaterialResina {
  id: number;
  nombre: string;
  abreviatura: string;
  densidad_g_cm3: number;
  difusividad_termica_m2s: number;
  temp_masa_c: number;
  temp_molde_c: number;
  temp_expulsion_c: number;
  precio_kg_eur: number;
  fuente?: string;
}

export interface MaterialAcero {
  id: number;
  designacion: string;
  norma?: string;
  precio_kg_eur: number;
  densidad_g_cm3: number;
  uso?: string;
}

export interface Education {
  institucion: string;
  titulo: string;
  fechaInicio?: string;
  fechaFin?: string;
  nivel?: string;
}

export interface Experience {
  empresa: string;
  puesto: string;
  fechaInicio?: string;
  fechaFin?: string;
  descripcion?: string;
}

export interface Candidate {
  id?: number;
  nombre: string;
  apellido: string;
  correo: string;
  telefono: string;
  direccion?: string;
  educacion?: Education[];
  experiencia?: Experience[];
  cvPath?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AutocompleteData {
  instituciones: string[];
  empresas: string[];
  puestos: string[];
}

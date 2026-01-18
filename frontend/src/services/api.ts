const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3010/api';

export const api = {
  // Crear candidato
  createCandidate: async (formData: FormData) => {
    const response = await fetch(`${API_BASE_URL}/candidates`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al crear el candidato');
    }

    return response.json();
  },

  // Obtener todos los candidatos
  getCandidates: async () => {
    const response = await fetch(`${API_BASE_URL}/candidates`);
    
    if (!response.ok) {
      throw new Error('Error al obtener los candidatos');
    }

    return response.json();
  },

  // Obtener datos de autocompletado
  getAutocompleteData: async () => {
    const response = await fetch(`${API_BASE_URL}/candidates/autocomplete`);
    
    if (!response.ok) {
      throw new Error('Error al obtener datos de autocompletado');
    }

    return response.json();
  },
};

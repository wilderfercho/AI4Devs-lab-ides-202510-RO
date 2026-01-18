import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { Candidate, Education, Experience, AutocompleteData } from '../types/candidate';
import './AddCandidate.css';

const AddCandidate: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [autocompleteData, setAutocompleteData] = useState<AutocompleteData>({
    instituciones: [],
    empresas: [],
    puestos: [],
  });

  const [formData, setFormData] = useState<Candidate>({
    nombre: '',
    apellido: '',
    correo: '',
    telefono: '',
    direccion: '',
    educacion: [],
    experiencia: [],
  });

  const [cvFile, setCvFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Cargar datos de autocompletado al montar el componente
  useEffect(() => {
    const loadAutocompleteData = async () => {
      try {
        const data = await api.getAutocompleteData();
        setAutocompleteData(data);
      } catch (err) {
        console.error('Error al cargar datos de autocompletado:', err);
      }
    };
    loadAutocompleteData();
  }, []);

  // Validar email
  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  // Validar formulario
  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.nombre.trim()) {
      newErrors.nombre = 'El nombre es obligatorio';
    }

    if (!formData.apellido.trim()) {
      newErrors.apellido = 'El apellido es obligatorio';
    }

    if (!formData.correo.trim()) {
      newErrors.correo = 'El correo electrónico es obligatorio';
    } else if (!validateEmail(formData.correo)) {
      newErrors.correo = 'El formato del correo electrónico no es válido';
    }

    if (!formData.telefono.trim()) {
      newErrors.telefono = 'El teléfono es obligatorio';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Manejar cambios en campos de texto
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    // Limpiar error del campo cuando el usuario empiece a escribir
    if (errors[name]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
  };

  // Manejar cambio de archivo CV
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const allowedTypes = [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      ];
      const allowedExtensions = ['.pdf', '.doc', '.docx'];

      const fileExtension = '.' + file.name.split('.').pop()?.toLowerCase();
      
      if (!allowedTypes.includes(file.type) && !allowedExtensions.includes(fileExtension)) {
        setError('Solo se permiten archivos PDF o DOCX');
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        setError('El archivo no debe exceder 5MB');
        return;
      }

      setCvFile(file);
      setError(null);
    }
  };

  // Agregar educación
  const handleAddEducation = () => {
    setFormData((prev) => ({
      ...prev,
      educacion: [...(prev.educacion || []), { institucion: '', titulo: '', fechaInicio: '', fechaFin: '', nivel: '' }],
    }));
  };

  // Eliminar educación
  const handleRemoveEducation = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      educacion: prev.educacion?.filter((_, i) => i !== index) || [],
    }));
  };

  // Actualizar educación
  const handleEducationChange = (index: number, field: keyof Education, value: string) => {
    setFormData((prev) => {
      const newEducacion = [...(prev.educacion || [])];
      newEducacion[index] = { ...newEducacion[index], [field]: value };
      return { ...prev, educacion: newEducacion };
    });
  };

  // Agregar experiencia
  const handleAddExperience = () => {
    setFormData((prev) => ({
      ...prev,
      experiencia: [...(prev.experiencia || []), { empresa: '', puesto: '', fechaInicio: '', fechaFin: '', descripcion: '' }],
    }));
  };

  // Eliminar experiencia
  const handleRemoveExperience = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      experiencia: prev.experiencia?.filter((_, i) => i !== index) || [],
    }));
  };

  // Actualizar experiencia
  const handleExperienceChange = (index: number, field: keyof Experience, value: string) => {
    setFormData((prev) => {
      const newExperiencia = [...(prev.experiencia || [])];
      newExperiencia[index] = { ...newExperiencia[index], [field]: value };
      return { ...prev, experiencia: newExperiencia };
    });
  };

  // Manejar envío del formulario
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      const formDataToSend = new FormData();
      formDataToSend.append('nombre', formData.nombre);
      formDataToSend.append('apellido', formData.apellido);
      formDataToSend.append('correo', formData.correo);
      formDataToSend.append('telefono', formData.telefono);
      
      if (formData.direccion) {
        formDataToSend.append('direccion', formData.direccion);
      }

      if (formData.educacion && formData.educacion.length > 0) {
        formDataToSend.append('educacion', JSON.stringify(formData.educacion));
      }

      if (formData.experiencia && formData.experiencia.length > 0) {
        formDataToSend.append('experiencia', JSON.stringify(formData.experiencia));
      }

      if (cvFile) {
        formDataToSend.append('cv', cvFile);
      }

      await api.createCandidate(formDataToSend);
      setSuccess(true);

      // Limpiar formulario después de 2 segundos y redirigir
      setTimeout(() => {
        navigate('/');
      }, 2000);
    } catch (err: any) {
      setError(err.message || 'Error al añadir el candidato. Por favor, intente nuevamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="add-candidate">
      <div className="add-candidate-container">
        <header className="form-header">
          <h1>Añadir Nuevo Candidato</h1>
          <button onClick={() => navigate('/')} className="back-button">
            ← Volver al Dashboard
          </button>
        </header>

        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        {success && (
          <div className="alert alert-success" role="alert">
            ¡Candidato añadido exitosamente! Redirigiendo al dashboard...
          </div>
        )}

        <form onSubmit={handleSubmit} className="candidate-form">
          {/* Información Básica */}
          <section className="form-section">
            <h2>Información Básica</h2>
            
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="nombre">
                  Nombre <span className="required">*</span>
                </label>
                <input
                  type="text"
                  id="nombre"
                  name="nombre"
                  value={formData.nombre}
                  onChange={handleInputChange}
                  className={errors.nombre ? 'error' : ''}
                  aria-invalid={!!errors.nombre}
                  aria-describedby={errors.nombre ? 'nombre-error' : undefined}
                />
                {errors.nombre && (
                  <span id="nombre-error" className="error-message" role="alert">
                    {errors.nombre}
                  </span>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="apellido">
                  Apellido <span className="required">*</span>
                </label>
                <input
                  type="text"
                  id="apellido"
                  name="apellido"
                  value={formData.apellido}
                  onChange={handleInputChange}
                  className={errors.apellido ? 'error' : ''}
                  aria-invalid={!!errors.apellido}
                  aria-describedby={errors.apellido ? 'apellido-error' : undefined}
                />
                {errors.apellido && (
                  <span id="apellido-error" className="error-message" role="alert">
                    {errors.apellido}
                  </span>
                )}
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="correo">
                  Correo Electrónico <span className="required">*</span>
                </label>
                <input
                  type="email"
                  id="correo"
                  name="correo"
                  value={formData.correo}
                  onChange={handleInputChange}
                  className={errors.correo ? 'error' : ''}
                  aria-invalid={!!errors.correo}
                  aria-describedby={errors.correo ? 'correo-error' : undefined}
                />
                {errors.correo && (
                  <span id="correo-error" className="error-message" role="alert">
                    {errors.correo}
                  </span>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="telefono">
                  Teléfono <span className="required">*</span>
                </label>
                <input
                  type="tel"
                  id="telefono"
                  name="telefono"
                  value={formData.telefono}
                  onChange={handleInputChange}
                  className={errors.telefono ? 'error' : ''}
                  aria-invalid={!!errors.telefono}
                  aria-describedby={errors.telefono ? 'telefono-error' : undefined}
                />
                {errors.telefono && (
                  <span id="telefono-error" className="error-message" role="alert">
                    {errors.telefono}
                  </span>
                )}
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="direccion">Dirección</label>
              <textarea
                id="direccion"
                name="direccion"
                value={formData.direccion}
                onChange={handleInputChange}
                rows={3}
              />
            </div>
          </section>

          {/* Educación */}
          <section className="form-section">
            <div className="section-header">
              <h2>Educación</h2>
              <button type="button" onClick={handleAddEducation} className="add-button">
                + Añadir Educación
              </button>
            </div>

            {formData.educacion?.map((edu, index) => (
              <div key={index} className="array-item">
                <div className="form-row">
                  <div className="form-group">
                    <label>Institución</label>
                    <input
                      type="text"
                      list={`instituciones-${index}`}
                      value={edu.institucion}
                      onChange={(e) => handleEducationChange(index, 'institucion', e.target.value)}
                      placeholder="Nombre de la institución"
                    />
                    <datalist id={`instituciones-${index}`}>
                      {autocompleteData.instituciones.map((inst, i) => (
                        <option key={i} value={inst} />
                      ))}
                    </datalist>
                  </div>

                  <div className="form-group">
                    <label>Título</label>
                    <input
                      type="text"
                      value={edu.titulo}
                      onChange={(e) => handleEducationChange(index, 'titulo', e.target.value)}
                      placeholder="Título obtenido"
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Nivel</label>
                    <input
                      type="text"
                      value={edu.nivel || ''}
                      onChange={(e) => handleEducationChange(index, 'nivel', e.target.value)}
                      placeholder="Ej: Licenciatura, Maestría, etc."
                    />
                  </div>

                  <div className="form-group">
                    <label>Fecha Inicio</label>
                    <input
                      type="date"
                      value={edu.fechaInicio || ''}
                      onChange={(e) => handleEducationChange(index, 'fechaInicio', e.target.value)}
                    />
                  </div>

                  <div className="form-group">
                    <label>Fecha Fin</label>
                    <input
                      type="date"
                      value={edu.fechaFin || ''}
                      onChange={(e) => handleEducationChange(index, 'fechaFin', e.target.value)}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleRemoveEducation(index)}
                  className="remove-button"
                >
                  Eliminar
                </button>
              </div>
            ))}
          </section>

          {/* Experiencia Laboral */}
          <section className="form-section">
            <div className="section-header">
              <h2>Experiencia Laboral</h2>
              <button type="button" onClick={handleAddExperience} className="add-button">
                + Añadir Experiencia
              </button>
            </div>

            {formData.experiencia?.map((exp, index) => (
              <div key={index} className="array-item">
                <div className="form-row">
                  <div className="form-group">
                    <label>Empresa</label>
                    <input
                      type="text"
                      list={`empresas-${index}`}
                      value={exp.empresa}
                      onChange={(e) => handleExperienceChange(index, 'empresa', e.target.value)}
                      placeholder="Nombre de la empresa"
                    />
                    <datalist id={`empresas-${index}`}>
                      {autocompleteData.empresas.map((emp, i) => (
                        <option key={i} value={emp} />
                      ))}
                    </datalist>
                  </div>

                  <div className="form-group">
                    <label>Puesto</label>
                    <input
                      type="text"
                      list={`puestos-${index}`}
                      value={exp.puesto}
                      onChange={(e) => handleExperienceChange(index, 'puesto', e.target.value)}
                      placeholder="Puesto ocupado"
                    />
                    <datalist id={`puestos-${index}`}>
                      {autocompleteData.puestos.map((puesto, i) => (
                        <option key={i} value={puesto} />
                      ))}
                    </datalist>
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Fecha Inicio</label>
                    <input
                      type="date"
                      value={exp.fechaInicio || ''}
                      onChange={(e) => handleExperienceChange(index, 'fechaInicio', e.target.value)}
                    />
                  </div>

                  <div className="form-group">
                    <label>Fecha Fin</label>
                    <input
                      type="date"
                      value={exp.fechaFin || ''}
                      onChange={(e) => handleExperienceChange(index, 'fechaFin', e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>Descripción</label>
                  <textarea
                    value={exp.descripcion || ''}
                    onChange={(e) => handleExperienceChange(index, 'descripcion', e.target.value)}
                    rows={3}
                    placeholder="Descripción de responsabilidades y logros"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => handleRemoveExperience(index)}
                  className="remove-button"
                >
                  Eliminar
                </button>
              </div>
            ))}
          </section>

          {/* Carga de CV */}
          <section className="form-section">
            <h2>Documento CV</h2>
            <div className="form-group">
              <label htmlFor="cv">
                Cargar CV (PDF o DOCX) <span className="optional">(Opcional)</span>
              </label>
              <input
                type="file"
                id="cv"
                name="cv"
                accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={handleFileChange}
              />
              {cvFile && (
                <p className="file-info">
                  Archivo seleccionado: {cvFile.name} ({(cvFile.size / 1024 / 1024).toFixed(2)} MB)
                </p>
              )}
            </div>
          </section>

          {/* Botones de acción */}
          <div className="form-actions">
            <button type="button" onClick={() => navigate('/')} className="cancel-button">
              Cancelar
            </button>
            <button type="submit" className="submit-button" disabled={loading}>
              {loading ? 'Guardando...' : 'Añadir Candidato'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddCandidate;

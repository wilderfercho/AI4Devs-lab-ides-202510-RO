import { Router, Request, Response, NextFunction } from 'express';
import multer from 'multer';
import prisma from '../index';
import { upload } from '../middleware/upload';
import path from 'path';

const router = Router();

// Interfaz para los datos del candidato
interface CandidateData {
  nombre: string;
  apellido: string;
  correo: string;
  telefono: string;
  direccion?: string;
  educacion?: Array<{
    institucion: string;
    titulo: string;
    fechaInicio?: string;
    fechaFin?: string;
    nivel?: string;
  }>;
  experiencia?: Array<{
    empresa: string;
    puesto: string;
    fechaInicio?: string;
    fechaFin?: string;
    descripcion?: string;
  }>;
}

// Validar formato de email
const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

// Middleware para manejar errores de multer
const handleMulterError = (err: any, req: Request, res: Response, next: NextFunction) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        error: 'El archivo es demasiado grande. El tamaño máximo es 5MB',
      });
    }
    return res.status(400).json({
      error: 'Error al procesar el archivo: ' + err.message,
    });
  }
  if (err) {
    return res.status(400).json({
      error: err.message || 'Error al procesar el archivo',
    });
  }
  next();
};

// Endpoint para crear un candidato
router.post('/', upload.single('cv'), handleMulterError, async (req: Request, res: Response) => {
  try {
    // Log para debugging (solo en desarrollo)
    if (process.env.NODE_ENV === 'development') {
      console.log('Body recibido:', req.body);
      console.log('Archivo recibido:', req.file);
    }

    const {
      nombre,
      apellido,
      correo,
      telefono,
      direccion,
      educacion,
      experiencia,
    } = req.body;

    // Validar campos obligatorios (trim para eliminar espacios)
    const nombreTrimmed = nombre?.trim();
    const apellidoTrimmed = apellido?.trim();
    const correoTrimmed = correo?.trim();
    const telefonoTrimmed = telefono?.trim();

    if (!nombreTrimmed || !apellidoTrimmed || !correoTrimmed || !telefonoTrimmed) {
      return res.status(400).json({
        error: 'Los campos nombre, apellido, correo y teléfono son obligatorios',
      });
    }

    // Validar formato de email
    if (!isValidEmail(correoTrimmed)) {
      return res.status(400).json({
        error: 'El formato del correo electrónico no es válido',
      });
    }

    // Parsear JSON de educación y experiencia si existen
    let educacionParsed = null;
    let experienciaParsed = null;

    // Manejar educación
    if (educacion) {
      // Si es string vacío o "[]", ignorar
      if (typeof educacion === 'string' && (educacion.trim() === '' || educacion.trim() === '[]')) {
        educacionParsed = null;
      } else {
        try {
          educacionParsed = typeof educacion === 'string' ? JSON.parse(educacion) : educacion;
          // Validar que sea un array
          if (!Array.isArray(educacionParsed)) {
            educacionParsed = null;
          } else if (educacionParsed.length === 0) {
            educacionParsed = null;
          }
        } catch (error) {
          console.error('Error al parsear educación:', error);
          return res.status(400).json({
            error: 'El formato de educación no es válido',
          });
        }
      }
    }

    // Manejar experiencia
    if (experiencia) {
      // Si es string vacío o "[]", ignorar
      if (typeof experiencia === 'string' && (experiencia.trim() === '' || experiencia.trim() === '[]')) {
        experienciaParsed = null;
      } else {
        try {
          experienciaParsed = typeof experiencia === 'string' ? JSON.parse(experiencia) : experiencia;
          // Validar que sea un array
          if (!Array.isArray(experienciaParsed)) {
            experienciaParsed = null;
          } else if (experienciaParsed.length === 0) {
            experienciaParsed = null;
          }
        } catch (error) {
          console.error('Error al parsear experiencia:', error);
          return res.status(400).json({
            error: 'El formato de experiencia no es válido',
          });
        }
      }
    }

    // Obtener ruta del archivo si se subió
    const cvPath = req.file ? `/uploads/${req.file.filename}` : null;

    // Preparar datos para Prisma
    const candidateData: any = {
      nombre: nombreTrimmed,
      apellido: apellidoTrimmed,
      correo: correoTrimmed,
      telefono: telefonoTrimmed,
      direccion: direccion?.trim() || null,
      educacion: educacionParsed,
      experiencia: experienciaParsed,
      cvPath,
    };

    // Log para debugging (solo en desarrollo)
    if (process.env.NODE_ENV === 'development') {
      console.log('Datos a guardar en BD:', JSON.stringify(candidateData, null, 2));
    }

    // Crear candidato en la base de datos
    const candidate = await prisma.candidate.create({
      data: candidateData,
    });

    res.status(201).json({
      message: 'Candidato añadido exitosamente',
      candidate,
    });
  } catch (error: any) {
    console.error('Error al crear candidato:', error);
    console.error('Stack trace:', error.stack);
    
    // Si hay error y se subió un archivo, eliminarlo
    if (req.file) {
      try {
        const fs = require('fs');
        const filePath = path.join(__dirname, '../../uploads', req.file.filename);
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      } catch (fileError) {
        console.error('Error al eliminar archivo:', fileError);
      }
    }

    // Manejar errores específicos de Prisma
    if (error.code === 'P2002') {
      return res.status(400).json({
        error: 'Ya existe un candidato con este correo electrónico',
      });
    }

    if (error.code === 'P1001') {
      return res.status(500).json({
        error: 'No se puede conectar a la base de datos. Verifique la configuración.',
      });
    }

    // Error genérico con detalles en desarrollo
    res.status(500).json({
      error: 'Error al procesar la solicitud',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined,
      code: process.env.NODE_ENV === 'development' ? error.code : undefined,
    });
  }
});

// Endpoint para obtener todos los candidatos (útil para autocompletado)
router.get('/', async (req: Request, res: Response) => {
  try {
    const candidates = await prisma.candidate.findMany({
      select: {
        id: true,
        nombre: true,
        apellido: true,
        educacion: true,
        experiencia: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    res.json(candidates);
  } catch (error: any) {
    console.error('Error al obtener candidatos:', error);
    res.status(500).json({
      error: 'Error al obtener los candidatos',
    });
  }
});

// Endpoint para obtener datos de autocompletado (educación y experiencia únicas)
router.get('/autocomplete', async (req: Request, res: Response) => {
  try {
    const candidates = await prisma.candidate.findMany({
      select: {
        educacion: true,
        experiencia: true,
      },
    });

    // Extraer instituciones y empresas únicas
    const instituciones = new Set<string>();
    const empresas = new Set<string>();
    const puestos = new Set<string>();

    candidates.forEach((candidate) => {
      if (candidate.educacion && Array.isArray(candidate.educacion)) {
        candidate.educacion.forEach((edu: any) => {
          if (edu.institucion) instituciones.add(edu.institucion);
        });
      }
      if (candidate.experiencia && Array.isArray(candidate.experiencia)) {
        candidate.experiencia.forEach((exp: any) => {
          if (exp.empresa) empresas.add(exp.empresa);
          if (exp.puesto) puestos.add(exp.puesto);
        });
      }
    });

    res.json({
      instituciones: Array.from(instituciones),
      empresas: Array.from(empresas),
      puestos: Array.from(puestos),
    });
  } catch (error: any) {
    console.error('Error al obtener datos de autocompletado:', error);
    res.status(500).json({
      error: 'Error al obtener datos de autocompletado',
    });
  }
});

export default router;

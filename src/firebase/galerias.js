import { 
  collection, 
  addDoc, 
  getDocs, 
  updateDoc, 
  deleteDoc, 
  doc, 
  orderBy, 
  query,
  serverTimestamp,
  getDoc
} from 'firebase/firestore';
import { 
  ref as storageRef, 
  uploadBytes, 
  getDownloadURL, 
  deleteObject,
  getBlob,
  getMetadata
} from 'firebase/storage';
import { db, storage } from './config';

const MAXIMA_DIMENSION_WEBP = 1600;
const CALIDAD_WEBP = 0.76;

const convertirImagenWebp = async (imagen) => {
  if (typeof createImageBitmap !== 'function') {
    throw new Error('Este navegador no permite convertir imágenes a WebP.');
  }

  const bitmap = await createImageBitmap(imagen);
  try {
    const escala = Math.min(1, MAXIMA_DIMENSION_WEBP / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * escala);
    canvas.height = Math.round(bitmap.height * escala);

    const contexto = canvas.getContext('2d');
    if (!contexto) throw new Error('No se pudo preparar la imagen para conversión.');
    contexto.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    const webp = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', CALIDAD_WEBP));
    if (!webp || webp.type !== 'image/webp') {
      throw new Error('El navegador no pudo exportar la foto en formato WebP.');
    }

    return webp;
  } finally {
    bitmap.close();
  }
};

const esUrlWebp = (url) => {
  try {
    return new URL(url).pathname.toLowerCase().endsWith('.webp');
  } catch {
    return false;
  }
};

// Crear galería/sección
export const crearGaleria = async (datos) => {
  try {
    const docRef = await addDoc(collection(db, 'galerias'), {
      titulo: datos.titulo,
      descripcion: datos.descripcion || '',
      fotos: datos.fotos || [],
      orden: datos.orden || 0,
      activa: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    return docRef.id;
  } catch (error) {
    // // console.error('Error al crear galería:', error);
    throw error;
  }
};

// Obtener todas las galerías
export const obtenerGalerias = async () => {
  try {
    const q = query(collection(db, 'galerias'), orderBy('orden', 'asc'));
    const querySnapshot = await getDocs(q);
    const galerias = [];
    querySnapshot.forEach((doc) => {
      galerias.push({
        id: doc.id,
        ...doc.data()
      });
    });
    return galerias;
  } catch (error) {
    // // console.error('Error al obtener galerías:', error);
    throw error;
  }
};

// Actualizar galería
export const actualizarGaleria = async (id, datos) => {
  try {
    const docRef = doc(db, 'galerias', id);
    await updateDoc(docRef, {
      ...datos,
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    // // console.error('Error al actualizar galería:', error);
    throw error;
  }
};

// Eliminar galería
export const eliminarGaleria = async (id) => {
  try {
    // Eliminar fotos de storage primero
    const galeriaRef = doc(db, 'galerias', id);
    const galeriaSnap = await getDocs(collection(db, 'galerias'));
    
    for (const docSnap of galeriaSnap.docs) {
      if (docSnap.id === id) {
        const fotos = docSnap.data().fotos || [];
        for (const foto of fotos) {
          try {
            const photoRef = storageRef(storage, foto.url);
            await deleteObject(photoRef);
          } catch (e) {
          }
        }
      }
    }
    
    await deleteDoc(galeriaRef);
  } catch (error) {
    // // console.error('Error al eliminar galería:', error);
    throw error;
  }
};

// Subir foto a galería
export const subirFotoGaleria = async (galeriaId, file) => {
  try {
    const webp = await convertirImagenWebp(file);
    const nombreBase = file.name.replace(/\.[^.]+$/, '').replace(/[^\w.-]+/g, '_');
    const fileName = `${Date.now()}_${nombreBase || 'foto'}.webp`;
    const photoRef = storageRef(storage, `galerias/${galeriaId}/${fileName}`);
    
    await uploadBytes(photoRef, webp, { contentType: 'image/webp' });
    const url = await getDownloadURL(photoRef);

    return {
      url,
      nombre: fileName,
      uploadedAt: new Date().toISOString()
    };
  } catch (error) {
    // // console.error('Error al subir foto:', error);
    throw error;
  }
};

export const convertirGaleriasExistentesAWebp = async () => {
  const snapshot = await getDocs(collection(db, 'galerias'));
  const resultado = { convertidas: 0, omitidas: 0, errores: [] };

  for (const galeriaSnap of snapshot.docs) {
    const datos = galeriaSnap.data();
    const fotos = Array.isArray(datos.fotos) ? datos.fotos : [];
    let cambios = 0;
    const nuevasFotos = [];
    const referenciasNuevas = [];

    for (const foto of fotos) {
      if (!foto?.url || esUrlWebp(foto.url)) {
        resultado.omitidas++;
        nuevasFotos.push(foto);
        continue;
      }

      let nuevaReferencia = null;
      let archivoSubido = false;
      try {
        const referenciaOriginal = storageRef(storage, foto.url);
        const [imagenOriginal, metadataOriginal] = await Promise.all([
          getBlob(referenciaOriginal),
          getMetadata(referenciaOriginal)
        ]);
        const webp = await convertirImagenWebp(imagenOriginal);
        const nombreBase = metadataOriginal.name.replace(/\.[^.]+$/, '');
        const directorio = metadataOriginal.fullPath.slice(0, -metadataOriginal.name.length);
        const rutaWebp = `${directorio}${nombreBase}-${crypto.randomUUID()}.webp`;
        nuevaReferencia = storageRef(storage, rutaWebp);
        await uploadBytes(nuevaReferencia, webp, { contentType: 'image/webp' });
        archivoSubido = true;
        const urlWebp = await getDownloadURL(nuevaReferencia);

        nuevasFotos.push({
          ...foto,
          url: urlWebp,
          nombre: (foto.nombre || metadataOriginal.name).replace(/\.[^.]+$/, '.webp'),
          originalUrl: foto.originalUrl || foto.url
        });
        referenciasNuevas.push(nuevaReferencia);
        cambios++;
      } catch (error) {
        if (nuevaReferencia && archivoSubido) {
          try {
            await deleteObject(nuevaReferencia);
          } catch (cleanupError) {
            resultado.errores.push({
              galeria: datos.titulo || galeriaSnap.id,
              foto: foto.nombre || foto.url,
              mensaje: `No se pudo limpiar el archivo WebP temporal: ${cleanupError.message}`
            });
          }
        }

        nuevasFotos.push(foto);
        resultado.errores.push({
          galeria: datos.titulo || galeriaSnap.id,
          foto: foto.nombre || foto.url,
          mensaje: error.message
        });
      }
    }

    if (cambios === 0) continue;

    try {
      await updateDoc(doc(db, 'galerias', galeriaSnap.id), {
        fotos: nuevasFotos,
        updatedAt: serverTimestamp()
      });
      resultado.convertidas += cambios;
    } catch (error) {
      resultado.errores.push({
        galeria: datos.titulo || galeriaSnap.id,
        foto: '',
        mensaje: `No se pudieron guardar los nuevos enlaces: ${error.message}`
      });
      for (const referencia of referenciasNuevas) {
        try {
          await deleteObject(referencia);
        } catch (cleanupError) {
          resultado.errores.push({
            galeria: datos.titulo || galeriaSnap.id,
            foto: referencia.name,
            mensaje: `No se pudo limpiar el archivo WebP temporal: ${cleanupError.message}`
          });
        }
      }
    }
  }

  return resultado;
};

// Agregar foto a galería
export const agregarFotoAGaleria = async (galeriaId, fotoData) => {
  try {
    const galeriaRef = doc(db, 'galerias', galeriaId);
    const galeriaSnap = await getDoc(galeriaRef);
    const fotoActual = galeriaSnap.exists() ? galeriaSnap.data().fotos || [] : [];
    
    fotoActual.push(fotoData);
    
    await updateDoc(galeriaRef, {
      fotos: fotoActual,
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    // // console.error('Error al agregar foto:', error);
    throw error;
  }
};

// Eliminar foto de galería
export const eliminarFotoDeGaleria = async (galeriaId, fotoUrl) => {
  try {
    // Eliminar de storage
    const photoRef = storageRef(storage, fotoUrl);
    await deleteObject(photoRef);
    
    // Actualizar documento
    const galeriaRef = doc(db, 'galerias', galeriaId);
    const galeriaSnap = await getDocs(collection(db, 'galerias'));
    
    for (const docSnap of galeriaSnap.docs) {
      if (docSnap.id === galeriaId) {
        const fotos = docSnap.data().fotos || [];
        const fotosFiltradas = fotos.filter(f => f.url !== fotoUrl);
        
        await updateDoc(galeriaRef, {
          fotos: fotosFiltradas,
          updatedAt: serverTimestamp()
        });
        break;
      }
    }
  } catch (error) {
    // // console.error('Error al eliminar foto:', error);
    throw error;
  }
};

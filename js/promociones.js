import {cargarCatalogoPublico} from './catalogo.js';

// Las promociones públicas se leen del mismo catálogo publicado en Barrio Digital.
export async function promocionVigente(){
  const data = await cargarCatalogoPublico();
  const promocion = (data.promociones || [])[0];

  if(!promocion) return null;

  const primerProductoId = (promocion.productos || [])[0] || null;
  const producto = (data.productos || []).find(item => item.id === primerProductoId);
  const imagen = (producto?.imagenes || []).find(item => item.es_principal)
    || (producto?.imagenes || [])[0]
    || null;

  return {
    id: promocion.id,
    producto_id: primerProductoId,
    titulo: promocion.nombre,
    descripcion: promocion.descripcion || '',
    imagen_url: imagen?.url || '',
    termina_en: promocion.fecha_fin,
    tipo_promocion: promocion.tipo_promocion,
    valor: promocion.valor,
    productos: promocion.productos || []
  };
}

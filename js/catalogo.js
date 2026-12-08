import {CONFIG} from './config.js';

// Barrio Administración es la única fuente de categorías, productos,
// precios, disponibilidad, fotografías y promociones del catálogo público.
export async function cargarCatalogoPublico(){
  const url = new URL(CONFIG.catalogoApiUrl);
  url.searchParams.set('slug', CONFIG.catalogoSlug);

  const respuesta = await fetch(url.toString(), {
    method: 'GET',
    cache: 'no-store',
    headers: {'Accept':'application/json'}
  });

  const data = await respuesta.json().catch(() => null);

  if(!respuesta.ok || !data || data.ok !== true){
    if(respuesta.status === 404){
      throw new Error('El catálogo de El Dulce Sueño todavía está en borrador en Barrio Administración.');
    }
    throw new Error(data?.error || 'No fue posible consultar el catálogo de Barrio Digital.');
  }

  return data;
}

export async function cargarProductos(){
  const data = await cargarCatalogoPublico();
  const categoriasPorId = new Map(
    (data.categorias || []).map(categoria => [categoria.id, categoria.nombre])
  );

  return (data.productos || []).map(producto => {
    const precio = producto.precio === null || producto.precio === undefined
      ? null
      : Number(producto.precio);
    const imagenPrincipal = (producto.imagenes || []).find(imagen => imagen.es_principal)
      || (producto.imagenes || [])[0]
      || null;

    return {
      id: producto.id,
      supabaseId: producto.id,
      nombre: producto.nombre,
      categoria: categoriasPorId.get(producto.categoria_id) || 'Otros',
      descripcion: producto.descripcion || '',
      precio: Number.isFinite(precio) ? precio : null,
      disponible: Number.isFinite(precio) && precio >= 0,
      precioMuestra: producto.precio_muestra === true || String(producto.descripcion || '').includes('Precio ilustrativo'),
      destacado: false,
      variantes: [],
      extras: [],
      imagen: imagenPrincipal?.url || '',
      orden: producto.orden ?? 9999
    };
  }).sort((a,b) => a.orden - b.orden || a.nombre.localeCompare(b.nombre, 'es'));
}

export function categorias(productos){
  return ['Todos', ...new Set(productos.map(producto => producto.categoria))];
}

export function dinero(valor){
  if(valor === null || valor === undefined){
    return 'Precio por confirmar';
  }
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: CONFIG.moneda
  }).format(valor);
}

export function texto(valor){
  return String(valor ?? '').replace(/[&<>"']/g, caracter => ({
    '&':'&amp;',
    '<':'&lt;',
    '>':'&gt;',
    '"':'&quot;',
    "'":'&#39;'
  }[caracter]));
}

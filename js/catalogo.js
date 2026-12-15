import {CONFIG} from './config.js';

// Las fotografías originales viven dentro del repositorio y se empaquetan
// en la APK. Se usan como respaldo cuando Barrio Administración aún no
// tiene una imagen registrada en bd_producto_imagenes.
const FOTOS_PRODUCTOS = {
  'agua-de-sabor': 'agua-de-sabor.jpg',
  'agua-natural': 'agua-natural.jpg',
  'americano': 'cafe-americano.jpg',
  'arroz-con-leche': 'arroz-con-leche.jpg',
  'capuchino': 'capuchino.jpg',
  'cheesecake-de-fresa': 'cheesecake-fresa.jpg',
  'cheesecake-de-zanahoria': 'cheesecake-de-zanahoria.jpg',
  'chocoflan': 'chocoflan.jpg',
  'coca-cola': 'coca-cola.jpg',
  'cupcakes': 'cupcake.jpg',
  'frappe-clasico': 'frappe-clasico.jpg',
  'frappe-de-mazapan': 'frappe-mazapan.jpg',
  'frappe-de-moka': 'frappe-de-moka.jpg',
  'frappe-de-oreo': 'frappe-oreo.jpg',
  'fresas-con-crema': 'fresas-con-crema.jpg',
  'galletas-de-nuez': 'galletas-nuez.jpg',
  'galletas-de-torta-de-cielo': 'galletas-de-torta-de-cielo.jpg',
  'gelatina-de-fresa': 'gelatina-de-fresa.jpg',
  'gelatina-de-zanahoria': 'gelatina-de-zanahoria.jpg',
  'latte-caliente': 'latte-caliente.jpg',
  'latte-frio': 'latte-frio.jpg',
  'malteada-de-chocolate': 'malteada-de-chocolate.jpg',
  'malteada-de-fresa': 'malteada-fresa.jpg',
  'malteada-de-oreo': 'malteada-oreo.jpg',
  'malteada-de-vainilla': 'malteada-de-vainilla.jpg',
  'pastel-de-chocolate': 'pastel-de-chocolate.jpg',
  'pastel-de-tres-leches': 'pastel-tres-leches.jpg',
  'pastel-de-tres-leches-de-cajeta': 'pastel-de-tres-leches-de-cajeta.jpg',
  'pastel-de-tres-leches-de-chocolate': 'pastel-de-tres-leches-de-chocolate.jpg',
  'pastel-de-zanahoria': 'pastel-de-zanahoria.jpg',
  'pay-de-durazno': 'pay-de-durazno.jpg',
  'pay-de-fresa': 'pay-de-fresa.jpg',
  'pay-de-limon': 'pay-de-limon.jpg',
  'pay-de-queso': 'pay-queso.jpg',
  'smoothie-de-fresa': 'smoothie-fresa.jpg',
  'smoothie-de-mango': 'smoothie-de-mango.jpg',
  'torta-de-cielo-con-cajeta': 'torta-de-cielo-con-cajeta.jpg'
};

function claveImagen(nombre){
  return String(nombre || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function imagenLocalPorNombre(nombre){
  const archivo = FOTOS_PRODUCTOS[claveImagen(nombre)];
  return archivo ? `assets/productos/${archivo}` : '';
}

// Barrio Administración es la fuente principal del catálogo público.
// El JSON local permite mostrar una muestra completa cuando el catálogo
// todavía está en borrador o el servicio no está disponible.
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

async function cargarCatalogoLocal(){
  const respuesta = await fetch(new URL('../data/productos.json', import.meta.url), {
    cache: 'no-store',
    headers: {'Accept':'application/json'}
  });

  if(!respuesta.ok){
    throw new Error('No fue posible cargar el catálogo local de muestra.');
  }

  const lista = await respuesta.json();

  return lista.map((producto, indice) => {
    const precio = producto.precio === null || producto.precio === undefined
      ? null
      : Number(producto.precio);

    return {
      id: producto.id,
      nombre: producto.nombre,
      categoria: producto.categoria || 'Otros',
      descripcion: producto.descripcion || '',
      precio: Number.isFinite(precio) ? precio : null,
      disponible: producto.disponible === true && Number.isFinite(precio),
      precioMuestra: Number.isFinite(precio),
      destacado: producto.destacado === true,
      variantes: producto.variantes || [],
      extras: producto.extras || [],
      imagen: producto.imagen || imagenLocalPorNombre(producto.nombre),
      orden: indice
    };
  });
}

export async function cargarProductos(){
  // Modo de presentación: usar siempre el catálogo local completo y sus precios ilustrativos.
  if (CONFIG.modoDemo === true) return cargarCatalogoLocal();
  try {
    const data = await cargarCatalogoPublico();
    // Si el servicio responde correctamente pero aún no tiene productos publicados,
    // mostrar el catálogo local de demostración en lugar de una pantalla vacía.
    if (!Array.isArray(data.productos) || data.productos.length === 0) {
      console.info('Catálogo público vacío. Se mostrará la muestra local.');
      return await cargarCatalogoLocal();
    }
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
        imagen: imagenPrincipal?.url || imagenLocalPorNombre(producto.nombre),
        orden: producto.orden ?? 9999
      };
    }).sort((a,b) => a.orden - b.orden || a.nombre.localeCompare(b.nombre, 'es'));
  } catch (error) {
    console.warn('Catálogo en línea no disponible. Se cargará la muestra local.', error);
    return cargarCatalogoLocal();
  }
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

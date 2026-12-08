import {cp, mkdir, readdir} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const destino = path.join(root, 'www');

const excluir = new Set([
  '.git',
  'node_modules',
  'android',
  'www'
]);

await mkdir(destino, {recursive:true});

for (const nombre of await readdir(root)) {
  if (excluir.has(nombre)) continue;
  if (['package.json', 'package-lock.json', 'capacitor.config.json'].includes(nombre)) continue;

  const origen = path.join(root, nombre);
  const salida = path.join(destino, nombre);

  await cp(origen, salida, {
    recursive:true,
    force:true,
    filter:(archivo) => {
      const relativo = path.relative(root, archivo);
      const partes = relativo.split(path.sep);
      return !partes.some(parte => excluir.has(parte));
    }
  });
}

console.log('Sitio web copiado a www/ para compilar El Dulce Sueño en Android.');

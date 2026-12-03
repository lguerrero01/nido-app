import { readFile, writeFile } from 'node:fs/promises';

const sources = [
  { file: 'ponedoras.json', key: 'catalogo_aves', section: 'ponedoras' },
  { file: 'engorde.json', key: 'catalogo_engorde', section: 'de-engorde' },
];

const utf8 = new TextDecoder('utf-8', { fatal: true });
const windows1252 = new TextDecoder('windows-1252');
const originalByte = new Map(Array.from({ length: 256 }, (_, byte) => [
  windows1252.decode(Uint8Array.of(byte)), byte,
]));

function readable(value) {
  // Recupera caracteres UTF-8 interpretados como Windows-1252 solo en el resumen.
  return value.replace(/[\u0080-\uFFFF]+/gu, (part) => {
    try {
      const bytes = [...part].map((character) => originalByte.get(character) ?? 0);
      return bytes.includes(0) ? part : utf8.decode(Uint8Array.from(bytes));
    } catch {
      return part;
    }
  });
}

function label(value) {
  return readable(value).replaceAll('_', ' ')
    .replace(/\b(calido|calidos|frio|frios|docil|galpon|rustico|segun)\b/g, (word) => ({
      calido: 'cálido', calidos: 'cálidos', frio: 'frío', frios: 'fríos',
      docil: 'dócil', galpon: 'galpón', rustico: 'rústico', segun: 'según',
    })[word]);
}

function markdown({ beneficios, desventajas, clima, manejo }) {
  const feed = manejo.consumo_alimento_diario_g;
  const density = manejo.densidad_aves_m2_clima_calido;
  return [
    '## Beneficios',
    ...beneficios.map((item) => `- ${readable(item)}`),
    '',
    '## Desventajas',
    ...desventajas.map((item) => `- ${readable(item)}`),
    '',
    '## Clima',
    `- Climas ideales: ${clima.ideal.map(label).join(', ')}.`,
    `- Tolerancia al calor: ${label(clima.tolerancia_calor)}.`,
    `- Tolerancia al frío: ${label(clima.tolerancia_frio)}.`,
    `- ${readable(clima.notas)}`,
    '',
    '## Manejo',
    `- Sistemas recomendados: ${manejo.sistemas_recomendados.map(label).join(', ')}.`,
    ...(feed ? [`- Consumo diario de alimento: ${feed.min}–${feed.max} g por ave.`] : []),
    ...(density == null ? [] : [`- Densidad en clima cálido: ${density} aves/m².`]),
    ...(manejo.temperamento ? [`- Temperamento: ${label(manejo.temperamento)}.`] : []),
    `- Reproducible en granja: ${manejo.reproducible_en_granja ? 'sí' : 'no'}.`,
  ].join('\n');
}

function dollarQuote(value, tag) {
  let delimiter = `$${tag}$`;
  for (let suffix = 1; value.includes(delimiter); suffix++) {
    delimiter = `$${tag}_${suffix}$`;
  }
  return `${delimiter}${value}${delimiter}`;
}

const rows = [];
for (const { file, key, section } of sources) {
  const source = JSON.parse(await readFile(new URL(`../seed-data/${file}`, import.meta.url), 'utf8'));
  for (const [index, breed] of source[key].entries()) {
    rows.push(`  (
    (select id from public.library_sections where slug = ${dollarQuote(section, 'text')}),
    ${dollarQuote(breed.id, 'text')},
    ${dollarQuote(breed.nombre, 'text')},
    ${dollarQuote(markdown(breed), 'md')},
    ${dollarQuote(JSON.stringify(breed, null, 2), 'json')}::jsonb,
    ${index + 1}, true
  )`);
  }
}

const sql = `-- Generado por scripts/build-seed.mjs a partir de seed-data.
begin;

insert into public.library_articles (section_id, slug, title, body, data, sort_order, published)
values
${rows.join(',\n')}
on conflict (slug) do update set
  title = excluded.title,
  body = excluded.body,
  data = excluded.data,
  sort_order = excluded.sort_order,
  updated_at = now();

commit;
`;

await writeFile(new URL('../seed.sql', import.meta.url), sql, 'utf8');
console.log(`seed.sql generado con ${rows.length} artículos.`);

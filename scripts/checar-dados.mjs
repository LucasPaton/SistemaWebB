// Confere os CSVs de demonstração: colunas esperadas por src/services/api.ts e vínculos entre abas.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import Papa from 'papaparse';
import { brl, documento } from '../src/utils/formatar.ts';

const ler = (aba) =>
  Papa.parse(readFileSync(new URL(`../public/dados/${aba}.csv`, import.meta.url), 'utf8'), { skipEmptyLines: true }).data.slice(1);

const clientes = ler('clientes');
const contas = ler('contas');
const agencias = ler('agencias');
const so = (v) => v.replace(/\D/g, '');

for (const c of clientes) assert.equal(c.length, 12, `cliente ${c[0]}: 12 colunas`);
for (const c of contas) assert.equal(c.length, 6, `conta ${c[0]}: 6 colunas`);
for (const a of agencias) assert.equal(a.length, 4, `agência ${a[0]}: 4 colunas`);

// campo vazio não desloca colunas: cliente sem RG continua com a data na coluna 3
const semRg = clientes.find((c) => c[2] === '');
assert.ok(semRg && /^\d{4}-\d{2}-\d{2}$/.test(semRg[3]), 'cliente sem RG mantém as colunas');

const ids = clientes.map((c) => c[0]);
assert.equal(new Set(ids).size, ids.length, 'ids de cliente únicos');
const codigos = new Set(agencias.map((a) => Number(a[1])));
for (const c of clientes) assert.ok(codigos.has(Number(c[11])), `cliente ${c[0]}: agência ${c[11]} existe`);
const cpfs = new Set(clientes.map((c) => so(c[1])));
for (const c of contas) {
  assert.ok(cpfs.has(so(c[1])), `conta ${c[0]}: cliente existe`);
  assert.ok(['corrente', 'poupanca'].includes(c[2]), `conta ${c[0]}: tipo válido`);
  assert.ok(Number(c[5]) <= Number(c[4]), `conta ${c[0]}: crédito disponível <= limite`);
}
for (const c of clientes) assert.ok(['Solteiro', 'Casado', 'Viúvo', 'Divorciado'].includes(c[10]), `cliente ${c[0]}: estado civil`);

// formatação exibida na tela
assert.equal(brl(17175.7).replace(/\s/g, ' '), 'R$ 17.175,70');
assert.equal(documento('33890838634'), '338.908.386-34');
assert.equal(documento('12345678000195'), '12.345.678/0001-95');
assert.equal(documento('123'), '123');

console.log(`ok: ${clientes.length} clientes, ${contas.length} contas, ${agencias.length} agências`);

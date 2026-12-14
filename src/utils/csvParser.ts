import Papa from "papaparse";

// Baixa um CSV e devolve as linhas de dados (sem o cabeçalho) como listas de colunas.
// Campos vazios e campos entre aspas com vírgula são preservados na posição certa.
export const parseCSV = async (url: string): Promise<string[][]> => {
  const response = await fetch(url);
  if (!response.ok || !response.headers.get("content-type")?.includes("csv")) {
    throw new Error(`Falha ao baixar ${url}: HTTP ${response.status}`);
  }
  const result = Papa.parse<string[]>(await response.text(), { skipEmptyLines: true });
  return result.data.slice(1).map((colunas) => colunas.map((valor) => valor.trim()));
};

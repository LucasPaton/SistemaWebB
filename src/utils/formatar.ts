// Formatação de exibição em pt-BR.
const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export const brl = (valor: number): string => moeda.format(valor);

// Máscara de CPF (11 dígitos) ou CNPJ (14 dígitos); outro tamanho volta como veio.
export const documento = (valor: string): string => {
  const d = valor.replace(/\D/g, '');
  if (d.length === 11) return d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
  if (d.length === 14) return d.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5');
  return valor;
};

export const data = (valor: Date): string => valor.toLocaleDateString('pt-BR', { timeZone: 'UTC' });

export type Cidade = {
  nome: string
  estado: string
}

export const ESTADOS_DISPONIVEIS = ['SP'] as const
export type EstadoDisponivel = (typeof ESTADOS_DISPONIVEIS)[number]

/** Nomes de exibição dos estados disponíveis */
export const NOMES_ESTADOS: Record<EstadoDisponivel, string> = {
  SP: 'São Paulo (SP)',
}

/** Cidades validadas para o MVP — expandir conforme a operação crescer */
export const CIDADES_DISPONIVEIS: Cidade[] = [
  { nome: 'Taubaté', estado: 'SP' },
  { nome: 'Guaratinguetá', estado: 'SP' },
  { nome: 'Lorena', estado: 'SP' },
]

export const CIDADE_DEFAULT: Cidade = CIDADES_DISPONIVEIS[0]

export function cidadesPorEstado(estado: string): Cidade[] {
  return CIDADES_DISPONIVEIS.filter((c) => c.estado === estado)
}

export function buscarCidadePorNome(nome: string): Cidade | undefined {
  return CIDADES_DISPONIVEIS.find((c) => c.nome === nome)
}

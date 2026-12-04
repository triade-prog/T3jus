// Calculadora da Reforma Tributária (FI-26): a memória de cálculo, linha a linha. Cada linha
// guarda o rótulo, a fórmula, os valores usados, o resultado (já arredondado: as linhas seguintes
// usam esse valor) e os parâmetros com vigência e fonte.

import { dinheiro } from "./dinheiro.ts";
import { taxaTexto } from "./reforma_regras.ts";
import type { LinhaMemoria, ParametroCitado } from "./reforma_tipos.ts";

export interface NovaLinha {
  rotulo: string;
  formula: string;
  valores?: string[];
  periodo?: string | null;
  parametros?: ParametroCitado[];
}

export class Memoria {
  readonly linhas: LinhaMemoria[] = [];
  constructor(private secao: string) {}

  emSecao<T>(secao: string, fazer: () => T): T {
    const antes = this.secao;
    this.secao = secao;
    try {
      return fazer();
    } finally {
      this.secao = antes;
    }
  }

  /** Registra um valor em centavos e o devolve, para a próxima linha usar o mesmo número. */
  dinheiro(l: NovaLinha, centavos: bigint): bigint {
    this.linhas.push(this.base(l, { tipo: "DINHEIRO", valor: dinheiro(Number(centavos)) }));
    return centavos;
  }

  taxa(l: NovaLinha, taxa: bigint): bigint {
    this.linhas.push(this.base(l, { tipo: "TAXA", valor: taxaTexto(taxa) }));
    return taxa;
  }

  texto(l: NovaLinha, valor: string): void {
    this.linhas.push(this.base(l, { tipo: "TEXTO", valor }));
  }

  private base(l: NovaLinha, resultado: LinhaMemoria["resultado"]): LinhaMemoria {
    return {
      secao: this.secao,
      rotulo: l.rotulo,
      formula: l.formula,
      valores: l.valores ?? [],
      resultado,
      periodo: l.periodo ?? null,
      parametros: l.parametros ?? [],
    };
  }
}

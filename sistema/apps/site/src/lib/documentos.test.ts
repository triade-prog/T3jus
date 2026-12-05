// Termos de uso e Política de privacidade (F2.4, F2.30, SC-04): o texto publicado não tem ponto a
// confirmar nem frase condicionada, as âncoras são fixas e as remissões levam a lugares que existem.
//
// Enquanto a Política v2 tiver os [A CONFIRMAR] que esperam a Carol (o provedor da caixa de e-mail e
// o Grupo Tríade), a montagem dela falha de propósito e a build do site também. Aqui, a v2 da Política
// é trocada por uma cópia em que cada ponto a confirmar vira o texto da v1 (semPendencias), para o
// resto ser conferido. O documentos-pendencias.test.ts confere que a build falha só por isso; quando
// os pontos forem preenchidos, os dois arquivos avisam (veja os comentários lá).
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { documentosVigencia } from "../config";
import type * as Arquivos from "./arquivos";
import { documento, somarDias, transicao, versaoAtual, versoes } from "./documentos";

vi.mock("./arquivos", async (original) => {
  const { ARQUIVOS } = await original<typeof Arquivos>();
  const { semPendencias } = await import("./pendencias-teste");
  return { ARQUIVOS: Object.fromEntries(Object.entries(ARQUIVOS).map(([k, v]) => [k, semPendencias(v)])) };
});

const VIG2 = "15 de dezembro de 2026";

describe("SC-04 documentos do T3jus", () => {
  it("SC-04 cada documento tem as versões 1 e 2; a 2 em vigor com a data do cabeçalho, a 1 com a constante única", () => {
    for (const doc of ["termos", "privacidade"] as const) {
      expect(versoes(doc)).toEqual([1, 2]);
      expect(versaoAtual(doc)).toBe(2);
      expect(documento(doc).vigencia).toBe(VIG2);
      expect(documento(doc, 1, true).vigencia).toBe(documentosVigencia);
    }
  });

  it("SC-04 as datas da transição saem da vigência da v2: a v1 vale até a véspera para os demais e até a véspera dos 30 dias para quem já era cliente", () => {
    expect(somarDias("2026-12-15", 30)).toBe("14 de janeiro de 2027");
    expect(somarDias("1º de fevereiro de 2027", -1)).toBe("31 de janeiro de 2027");
    expect(somarDias("31 de janeiro de 2027", 1)).toBe("1º de fevereiro de 2027");
    expect(() => somarDias("[VIGÊNCIA]", 1)).toThrow();
    expect(transicao(VIG2)).toEqual({ ate: "14 de dezembro de 2026", ateClientes: "13 de janeiro de 2027", clientes: "14 de janeiro de 2027" });
    for (const doc of ["termos", "privacidade"] as const) {
      const v1 = documento(doc, 1, true);
      expect(v1.ate).toBe("14 de dezembro de 2026");
      expect(v1.seguinte).toEqual({ vigencia: VIG2, ateClientes: "13 de janeiro de 2027" });
      expect(documento(doc).seguinte).toBeUndefined();
      const registro = documento(doc).secoes.find((s) => s.id === "mudancas")!.html;
      expect(registro).toContain(`antes de ${VIG2}, vale a partir de 14 de janeiro de 2027`);
      expect(registro).toContain("1º de dezembro de 2026");
      expect(registro.indexOf("Versão 2")).toBeLessThan(registro.indexOf("Versão 1"));
    }
  });

  it("SC-04 a linha do tempo do teste é por versão: 4 passos na v1 e 5 na v2, com o encerramento até o 37º dia (D51.1)", () => {
    const passos = (html: string) => (html.match(/<figure class="tempo"[\s\S]*?<\/ol>/)![0].match(/<li/g) ?? []).length;
    const v1 = documento("termos", 1, true).secoes.find((s) => s.id === "teste-gratis")!.html;
    const v2 = documento("termos").secoes.find((s) => s.id === "teste-gratis")!.html;
    expect(passos(v1)).toBe(4);
    expect(v1).not.toContain("37º dia");
    expect(passos(v2)).toBe(5);
    expect(v2).toContain('<li class="cA"><span class="d" aria-hidden="true">37</span><b>Até o 37º dia</b>');
    expect(v2).toContain('id="5.4"');
    expect(v2).toContain("exceção ao aviso de 60 dias");
  });

  it("SC-04 Termos v2: a guarda passou ao 5.5, e o aceite registrado leva à Política (seção 4)", () => {
    const html = documento("termos").secoes.map((s) => s.html).join("");
    expect(html).toMatch(/id="5\.5"[\s\S]{0,200}Por quanto tempo os dados ficam guardados/);
    expect(html).toContain('href="/privacidade#dados-do-t3jus"');
    expect(html).toContain('id="5.7"');
  });

  it("F2.30 Política v2: o registro do aceite com o endereço de rede e o navegador nas seções 4 e 10", () => {
    const d = documento("privacidade");
    const sec = (id: string) => d.secoes.find((s) => s.id === id)!.html;
    expect(sec("dados-do-t3jus")).toContain("o endereço de rede (IP) e o navegador");
    expect(d.secoes.map((s) => s.html).join("")).toContain("Registro do aceite dos Termos de uso (com o endereço de rede e o navegador)");
  });

  it("SC-04 os Termos têm 18 seções numeradas, o resumo e o registro de mudanças", () => {
    for (const d of [documento("termos"), documento("termos", 1)]) {
    expect(d.secoes.filter((s) => s.n).map((s) => s.n)).toEqual(Array.from({ length: 18 }, (_, i) => String(i + 1)));
    expect(d.secoes[0]!.id).toBe("resumo");
    expect(d.secoes.at(-1)!.id).toBe("mudancas");
    expect(d.secoes.find((s) => s.id === "teste-gratis")!.html).toContain('class="tempo"');
    }
  });

  it("SC-04 a Política tem 14 seções numeradas, a primeira é o resumo", () => {
    for (const d of [documento("privacidade"), documento("privacidade", 1)]) {
      expect(d.secoes.filter((s) => s.n)).toHaveLength(14);
      expect(d.secoes[0]!.id).toBe("resumo");
    }
  });

  it("SC-04 nada a confirmar, nenhuma frase condicionada e os dados da empresa no texto", () => {
    for (const [doc, v] of [["termos", 1], ["termos", 2], ["privacidade", 1], ["privacidade", 2]] as const) {
      const html = documento(doc, v).secoes.map((s) => s.html).join("");
      expect(html).not.toMatch(/A CONFIRMAR|CONDICIONADO|\{\{|exemplo\.com/i);
      expect(html).toContain("60.814.144/0001-03");
      expect(html).toContain("mailto:contato@t3jus.pro");
    }
    expect(documento("privacidade").secoes.map((s) => s.html).join("")).toContain("mailto:privacidade@t3jus.pro");
  });

  it("SC-04 toda remissão interna leva a uma seção ou item que existe", () => {
    for (const [doc, v] of [["termos", 1], ["termos", 2], ["privacidade", 1], ["privacidade", 2]] as const) {
      const d = documento(doc, v);
      const html = d.secoes.map((s) => s.html).join("");
      const ids = new Set([...d.secoes.map((s) => s.id), ...[...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1])]);
      const alvos = [...html.matchAll(/<a [^>]*href="#([^"]+)"/g)].map((m) => m[1]);
      expect(alvos.length).toBeGreaterThan(0);
      for (const a of alvos) expect(ids.has(a), `${doc}: #${a}`).toBe(true);
    }
  });

  it("SC-04 na versão fixa, as remissões ao outro documento levam à versão fixa", () => {
    for (const v of [1, 2]) {
      const fixa = documento("termos", v, true).secoes.map((s) => s.html).join("");
      expect(fixa).toContain(`href="/privacidade/v${v}#compartilhamento"`);
    }
    const atual = documento("termos").secoes.map((s) => s.html).join("");
    expect(atual).toContain('href="/privacidade#compartilhamento"');
  });

  it("SC-04 o arquivo de cada versão tem fim de linha LF, sem CR, e termina em LF (protege o sha-256 do banco, F2.14)", () => {
    for (const doc of ["termos", "privacidade"] as const) {
      const pasta = join(import.meta.dirname, "../documentos", doc);
      for (const nome of readdirSync(pasta).filter((n) => /^v\d+\.md$/.test(n))) {
        const texto = readFileSync(join(pasta, nome), "utf8");
        expect(texto.includes("\r"), `${doc}/${nome}`).toBe(false);
        expect(texto.endsWith("\n"), `${doc}/${nome}`).toBe(true);
      }
    }
  });
});

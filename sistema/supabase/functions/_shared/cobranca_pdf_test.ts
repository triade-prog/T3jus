// O PDF da fatura e do recibo da cobrança (F1.21): uma página A4 em cada estado do desenho
// aprovado, sem códigos depois de paga ou cancelada, e os marcadores "A DEFINIR" só sem emissor.
import { assertEquals, assertRejects } from "@std/assert";
import { decodePDFRawStream, PDFDocument, PDFRawStream } from "pdf-lib";
import { arquivoCarne, arquivoDoc, pixChegaEm, comRotulosDeTipo, detalheItem, faixasEmTexto, ROTULO_TIPO_PDF, identificadorParcela, numeroDoc, pdfDaFatura, pdfDoCarne, pdfDoReciboDaFatura } from "./cobranca_pdf.ts";
import { BASE, CARNE, CARNE_DESCONTO, CARNES, ESTADOS, IMPLANTACAO_PDF } from "./cobranca_pdf_exemplos.ts";

Deno.test("F1.21: a fatura sai numa página A4 em cada estado do desenho", async () => {
  for (const [nome, d] of Object.entries(ESTADOS)) {
    const pdf = await PDFDocument.load(await pdfDaFatura(d));
    assertEquals(pdf.getPageCount(), 1, nome);
    const { width, height } = pdf.getPage(0).getSize();
    assertEquals([Math.round(width), Math.round(height)], [595, 842], nome);
    assertEquals(pdf.getTitle(), "Fatura 2026/0187 do T3jus, Cedro & Lima Advocacia", nome);
  }
});

Deno.test("F1.21: o recibo sai só de fatura paga, numa página", async () => {
  const pdf = await PDFDocument.load(await pdfDoReciboDaFatura(ESTADOS.paga!));
  assertEquals(pdf.getPageCount(), 1);
  await assertRejects(() => pdfDoReciboDaFatura(BASE));
});

Deno.test("F1.21: o número e o nome do arquivo seguem o Console", () => {
  assertEquals(numeroDoc(BASE), "2026/0187");
  assertEquals(arquivoDoc(BASE, false), "fatura-2026-0187.pdf");
  assertEquals(arquivoDoc(BASE, true), "recibo-2026-0187.pdf");
});

Deno.test("F1.21: o carnê sai com a capa e as 12 parcelas em 5 folhas A4, em cada estado do desenho", async () => {
  for (const [nome, d] of Object.entries(CARNES)) {
    const pdf = await PDFDocument.load(await pdfDoCarne(d));
    assertEquals(pdf.getPageCount(), 5, nome);
    assertEquals(pdf.getTitle(), "Carnê 2026/2027 do T3jus, Pequi Advocacia", nome);
  }
  // Capa e 4 parcelas: 5 faixas, em 2 folhas, sem folha em branco.
  assertEquals((await PDFDocument.load(await pdfDoCarne({ ...CARNE, parcelas: 4, itens: CARNE.itens.slice(0, 4) }))).getPageCount(), 2);
});

Deno.test("F1.21: o identificador da parcela e o nome do arquivo do carnê", () => {
  assertEquals(identificadorParcela("2026/2027", 3), "C20262027P03");
  assertEquals(arquivoCarne(CARNE), "carne-2026-2027.pdf");
});

Deno.test("F1.29 (CO-10): a capa do carnê diz as faixas; sem faixas, o valor único", () => {
  assertEquals(faixasEmTexto(CARNE_DESCONTO.faixas, 12, 39920), "3 × R$ 399,20 e 9 × R$ 499,00");
  assertEquals(faixasEmTexto(undefined, 12, 49000), "12 × R$ 490,00");
  assertEquals(
    faixasEmTexto([{ de: "a", ate: "a", quantidade: 1, valorCentavos: 39920 }, { de: "b", ate: "b", quantidade: 1, valorCentavos: 46820 }, { de: "c", ate: "c", quantidade: 10, valorCentavos: 56800 }], 12, 0),
    "1 × R$ 399,20, 1 × R$ 468,20 e 10 × R$ 568,00",
  );
});

Deno.test("CO-08: a 1ª fatura com a implantação e a isenção (1182) sai numa página", async () => {
  const d = {
    ...BASE,
    itens: [
      ...(BASE.itens ?? []),
      { tipo: "IMPLANTACAO" as const, descricao: "Implantação assistida · treino de toda a equipe e acompanhamento por 30 dias", quantidade: 1, valorUnitarioCentavos: 149000, valorCentavos: 149000 },
      { tipo: "ISENCAO" as const, descricao: "Isenção da implantação · Oferta de lançamento", quantidade: 1, valorUnitarioCentavos: -149000, valorCentavos: -149000 },
    ],
    implantacao: { nome: "Implantação assistida", descricao: "treino de toda a equipe e acompanhamento por 30 dias", condicao: "ISENTA" as const, condicaoTexto: "Oferta de lançamento", valorCentavos: 149000 },
  };
  const pdf = await PDFDocument.load(await pdfDaFatura(d));
  assertEquals(pdf.getPageCount(), 1);
});

Deno.test("CO-08 (F1.47): a fatura e o recibo com a implantação saem numa página A4, isenta e cobrada", async () => {
  for (const nome of ["isenta", "cobrada"] as const) {
    const pdf = await PDFDocument.load(await pdfDaFatura(IMPLANTACAO_PDF[nome]));
    assertEquals(pdf.getPageCount(), 1, nome);
    assertEquals(pdf.getTitle(), "Fatura 2027/0004 do T3jus, Cedro & Lima Advocacia", nome);
  }
  const recibo = await PDFDocument.load(await pdfDoReciboDaFatura(IMPLANTACAO_PDF.recibo));
  assertEquals(recibo.getPageCount(), 1);
});

Deno.test("CO-08 (F1.47): as linhas da implantação levam o rótulo do tipo, nunca Desconto", () => {
  assertEquals(comRotulosDeTipo(IMPLANTACAO_PDF.isenta), true);
  assertEquals(comRotulosDeTipo(BASE), false);
  assertEquals(ROTULO_TIPO_PDF.IMPLANTACAO, "Implantação");
  assertEquals(ROTULO_TIPO_PDF.ISENCAO, "Isenção");
  assertEquals(ROTULO_TIPO_PDF.DESCONTO, "Desconto");
  const [, , impl, isen] = IMPLANTACAO_PDF.isenta.itens!;
  assertEquals(detalheItem(IMPLANTACAO_PDF.isenta, impl!), "uma vez só, na 1ª fatura");
  assertEquals(detalheItem(IMPLANTACAO_PDF.isenta, isen!), "o valor aparece e a isenção também");
  assertEquals(detalheItem(IMPLANTACAO_PDF.cobrada, IMPLANTACAO_PDF.cobrada.itens![2]!), "uma vez só, na 1ª fatura · à vista");
  // A descrição do item é a da emissão: o PDF não busca nada ao vivo.
  assertEquals(isen!.descricao, "Isenção da implantação · Oferta de lançamento");
});

/** O texto escrito no PDF: as fontes padrão escrevem em hex (WinAnsi) dentro de cada página. */
async function textoDoPdf(bytes: Uint8Array): Promise<string> {
  const pdf = await PDFDocument.load(bytes);
  let out = "";
  for (const [, o] of pdf.context.enumerateIndirectObjects()) {
    if (!(o instanceof PDFRawStream)) continue;
    const s = new TextDecoder("latin1").decode(decodePDFRawStream(o).decode());
    for (const m of s.matchAll(/<([0-9A-Fa-f]+)> Tj/g)) {
      out += m[1]!.match(/../g)!.map((h) => String.fromCharCode(parseInt(h, 16))).join("") + " ";
    }
  }
  return out.replace(/\s+/g, " ");
}

Deno.test("F1.60: a fatura fala só do Pix do Mercado Pago, sem boleto nem Inter", async () => {
  const t = await textoDoPdf(await pdfDaFatura(ESTADOS.padrao!));
  assertEquals(t.includes("Pix · Mercado Pago"), true);
  assertEquals(t.includes("23h59"), true);
  assertEquals(/Inter|Boleto|boleto/.test(t), false);
  // Sem endereço: a linha do endereço não aparece, e nada de "o boleto não saiu".
  const se = await textoDoPdf(await pdfDaFatura(ESTADOS["sem-endereco"]!));
  assertEquals(/Endereço de cobrança|ENDEREÇO DE COBRANÇA|boleto/.test(se), false);
});

Deno.test("F1.60: em atraso com o Pix novo, a fatura é a 2ª via de 7 dias", async () => {
  const t = await textoDoPdf(await pdfDaFatura(ESTADOS["atraso-2via"]!));
  assertEquals(t.includes("2ª via de 20/11/2026"), true);
  assertEquals(t.includes("Este Pix novo vale até as 23h59 de 27/11/2026"), true);
  assertEquals(t.includes("O Pix da 1ª via deixou de valer"), true);
});

Deno.test("F1.60: o carnê é o calendário, com o Pix só nas parcelas já emitidas", async () => {
  assertEquals(pixChegaEm("2026-12-05"), "2026-11-15");
  assertEquals(pixChegaEm("2027-03-05"), "2027-02-13");
  const t = await textoDoPdf(await pdfDoCarne(CARNES.calendario!));
  assertEquals(t.includes("O Pix desta parcela chega em 16/10/2026."), true);
  assertEquals(t.includes("Este carnê é o calendário das 12 parcelas."), true);
  assertEquals((t.match(/Pix · Mercado Pago/g) ?? []).length, 1);
  assertEquals(/Inter|Boleto|boleto/.test(t), false);
  // Desligado, a parcela sem Pix segue "ainda não saem".
  const d = await textoDoPdf(await pdfDoCarne(CARNES["sem-codigos"]!));
  assertEquals(d.includes("desta parcela chega em"), false);
});

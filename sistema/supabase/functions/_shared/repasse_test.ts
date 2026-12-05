// O navegador que o repasse grava (F2.30; SC-04): sem caracteres de controle, até 300; sem cabeçalho, nulo.
import { assertEquals } from "@std/assert";
import { navegadorDaChamada } from "./repasse.ts";

Deno.test("F2.30: navegadorDaChamada limpa, corta em 300 e devolve nulo sem cabeçalho", () => {
  assertEquals(navegadorDaChamada(new Headers({ "x-cliente-navegador": " Mozilla/5.0\t(X11) " })), "Mozilla/5.0(X11)");
  assertEquals(navegadorDaChamada(new Headers({ "x-cliente-navegador": "é".repeat(400) }))?.length, 300);
  assertEquals(navegadorDaChamada(new Headers({ "x-cliente-navegador": "   " })), null);
  assertEquals(navegadorDaChamada(new Headers()), null);
});

// pnpm exec tsx scripts/test-utils.ts
import assert from "node:assert/strict";
import { bairroDe, classificarLink, score, whatsappDe } from "../src/lib/leadUtils";
import { ehComida, gruposDe } from "../src/lib/leads";

// tipos de negocio: a categoria do Google manda; o nome so entra se a categoria nao encaixar
assert.deepEqual(gruposDe({ categoria: "Confeitaria", nome: "X" }), ["confeitaria"]);
assert.deepEqual(gruposDe({ categoria: "Doceria", nome: "X" }), ["doceria"]);
assert.deepEqual(gruposDe({ categoria: "Loja de bolos", nome: "X" }), ["bolos"], "'Loja de bolos' nao pode cair tambem em lojas");
assert.deepEqual(gruposDe({ categoria: "Padaria", nome: "Padaria e Confeitaria João" }), ["padaria"]);
assert.deepEqual(gruposDe({ categoria: "Curso de Culinária", nome: "Ateliê Di Miranda Cake Design" }), ["bolos"], "sem encaixe na categoria, usa o nome");
assert.deepEqual(gruposDe({ categoria: "Serviço de emagrecimento", nome: "Mic Bezerra Personalizados" }), ["outros"]);
assert.deepEqual(gruposDe({ categoria: "Hamburgueria", nome: "X" }), ["lanchonete"]);
assert.deepEqual(gruposDe({ categoria: "Café", nome: "X" }), ["cafeteria"]);
assert.equal(ehComida({ categoria: "Pizzaria", nome: "X" }), true);
assert.equal(ehComida({ categoria: "Salão de beleza", nome: "X" }), false);

assert.equal(whatsappDe("(21) 96481-1558"), "5521964811558");
assert.equal(whatsappDe("+55 21 96481-1558"), "5521964811558");
assert.equal(whatsappDe("(21) 3601-2345"), "", "fixo nao tem WhatsApp");

assert.equal(bairroDe("R. Nossa Sra. de Fátima, 118 - Pita, São Gonçalo - RJ, 24417-010"), "Pita");
assert.equal(bairroDe("Rua X"), "");

assert.deepEqual(classificarLink("https://www.instagram.com/loja/"), { website: "", instagram: "https://www.instagram.com/loja/", facebook: "" });
assert.equal(classificarLink("https://www.instagram.com/whatsapp").instagram, "", "conta oficial do WhatsApp nao e do negocio");
assert.equal(classificarLink("https://linktr.ee/loja").website, "", "linktree nao e site");
assert.equal(classificarLink("https://doceria.com.br").website, "https://doceria.com.br");
assert.equal(classificarLink("javascript:alert(1)").website, "", "esquema estranho nao vira site");

assert.equal(score({ website: "", whatsapp: "55", instagram: "", nota: 4.5, avaliacoes: 100 }), 90);
assert.equal(score({ website: "x", whatsapp: "", instagram: "", nota: null, avaliacoes: 0 }), 0);
console.log("ok");

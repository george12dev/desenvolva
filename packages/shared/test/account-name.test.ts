import { describe, expect, it } from "vitest";
import { accountName, initialName } from "../src";

describe("nome sugerido pela conta", () => {
  it("usa o primeiro nome do Google (full_name)", () => {
    expect(accountName({ full_name: "George Feitosa", name: "George Feitosa" })).toBe("George");
  });
  it("prefere given_name quando existe (nomes compostos)", () => {
    expect(accountName({ given_name: "Maria Clara", full_name: "Maria Clara Souza" })).toBe("Maria Clara");
  });
  it("cai para name quando não há full_name", () => {
    expect(accountName({ name: "  Ana   Lima " })).toBe("Ana");
  });
  it("conta de e-mail/senha não sugere nada", () => {
    expect(accountName({})).toBe("");
    expect(accountName(null)).toBe("");
    expect(accountName(undefined)).toBe("");
    expect(accountName({ email: "joao@ex.com" })).toBe("");
  });
  it("ignora nome que é um e-mail e valores que não são texto", () => {
    expect(accountName({ name: "joao@ex.com" })).toBe("");
    expect(accountName({ full_name: 42 })).toBe("");
  });
  it("respeita o limite de 40 caracteres", () => {
    expect(accountName({ given_name: "A".repeat(60) })).toHaveLength(40);
  });
  it("não sobrescreve um nome que o usuário já salvou", () => {
    const sug = accountName({ full_name: "George Feitosa" });
    expect(initialName("Jorge", sug)).toBe("Jorge");
    expect(initialName("", sug)).toBe("George");
    expect(initialName("   ", sug)).toBe("George");
    expect(initialName("", accountName({}))).toBe("");
  });
});

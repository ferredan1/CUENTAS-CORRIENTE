import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { extraerItemsDelTextoComprobante } from "@/services/extraer-lineas-comprobante";
import { extraerTextoDePdf } from "./extract-text";

const PDFS_DANY = [
  "C:/Users/ferre/Downloads/Comprobante3326986946962843732.pdf",
  "C:/Users/ferre/Downloads/Comprobante.2131502303385753334.pdf",
  "C:/Users/ferre/Downloads/Comprobante.2526835322067933489.pdf",
] as const;

describe("extract-text", () => {
  for (const path of PDFS_DANY) {
    it(
      `extrae texto sin error: ${path.split("/").pop()}`,
      async () => {
        let buf: Buffer;
        try {
          buf = readFileSync(path);
        } catch {
          return;
        }

        const texto = await extraerTextoDePdf(buf);
        expect(texto.trim().length).toBeGreaterThan(100);
        expect(texto).toMatch(/FERRETERIA DANY/i);

        const items = extraerItemsDelTextoComprobante(texto);
        expect(items.length).toBeGreaterThan(0);
      },
      30_000,
    );
  }
});

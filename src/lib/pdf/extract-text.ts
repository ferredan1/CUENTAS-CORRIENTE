import { createRequire } from "node:module";
import { join } from "node:path";

/** Unifica saltos de línea y espacios raros del motor PDF (evita que el parser falle en silencio). */
export function normalizarTextoExtraidoPdf(texto: string): string {
  return texto
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    /** NBSP, narrow NBSP, figure/thin/punctuation space (común entre columnas en PDF). */
    .replace(/[\u00A0\u202F\u2007\u2009\u2008\u200A\u2000-\u2006]/g, " ")
    .replace(/[\u200B-\u200D\uFEFF]/g, "");
}

const requireFromProject = createRequire(join(process.cwd(), "package.json"));

type PdfParseFn = (
  buffer: Buffer,
  options?: { version?: string; max?: number },
) => Promise<{ text?: string }>;

const PDF_PARSE_VERSIONS = ["v2.0.550", "v1.10.100"] as const;

function mensajeError(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

function esErrorPdfParseRecuperable(e: unknown): boolean {
  const msg = mensajeError(e);
  return /Invalid number|FormatError|Illegal character|Missing PDF|corrupt|bad XRef/i.test(msg);
}

function loadPdfParse(): PdfParseFn {
  return requireFromProject("pdf-parse") as PdfParseFn;
}

async function extraerTextoConPdfParse(buffer: Buffer): Promise<string> {
  const pdfParse = loadPdfParse();
  let lastErr: unknown;

  for (const version of PDF_PARSE_VERSIONS) {
    try {
      const data = await pdfParse(buffer, { version, max: 0 });
      const raw = typeof data.text === "string" ? data.text : "";
      if (raw.trim()) return raw;
    } catch (e) {
      lastErr = e;
      if (!esErrorPdfParseRecuperable(e)) throw e;
    }
  }

  try {
    const data = await pdfParse(buffer, { max: 0 });
    const raw = typeof data.text === "string" ? data.text : "";
    if (raw.trim()) return raw;
  } catch (e) {
    lastErr = e;
    if (!esErrorPdfParseRecuperable(e)) throw e;
  }

  throw lastErr instanceof Error ? lastErr : new Error(mensajeError(lastErr));
}

type PdfTextItem = { str: string; transform: number[] };

async function extraerTextoConPdfjsDist(buffer: Buffer): Promise<string> {
  const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const doc = await getDocument({
    data: new Uint8Array(buffer),
    useSystemFonts: true,
    disableFontFace: true,
    isEvalSupported: false,
  }).promise;

  const pages: string[] = [];
  try {
    for (let pageNum = 1; pageNum <= doc.numPages; pageNum++) {
      const page = await doc.getPage(pageNum);
      const textContent = await page.getTextContent();

      let lastY: number | undefined;
      let text = "";
      for (const raw of textContent.items) {
        const item = raw as PdfTextItem;
        if (typeof item.str !== "string") continue;
        const y = item.transform[5];
        if (lastY === undefined || lastY === y) {
          text += item.str;
        } else {
          text += `\n${item.str}`;
        }
        lastY = y;
      }
      pages.push(text);
    }
  } finally {
    await doc.destroy();
  }

  return pages.join("\n\n");
}

/**
 * Extrae texto plano del PDF. Usa pdfjs-dist (más tolerante con PDFs Dux / «Ñ») y
 * pdf-parse como respaldo. pdf-parse se carga con require para no bundlear el worker en Next.
 */
export async function extraerTextoDePdf(buffer: Buffer): Promise<string> {
  const errores: string[] = [];

  try {
    const raw = await extraerTextoConPdfjsDist(buffer);
    if (raw.trim()) return normalizarTextoExtraidoPdf(raw);
    errores.push("pdfjs-dist no devolvió texto");
  } catch (e) {
    errores.push(`pdfjs-dist: ${mensajeError(e)}`);
  }

  try {
    const raw = await extraerTextoConPdfParse(buffer);
    if (raw.trim()) return normalizarTextoExtraidoPdf(raw);
    errores.push("pdf-parse no devolvió texto");
  } catch (e) {
    errores.push(`pdf-parse: ${mensajeError(e)}`);
  }

  throw new Error(errores.join(" | "));
}

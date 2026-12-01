import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import pdfParse from "pdf-parse";
import {
  extraerItemsDeTramoComprobante,
  extraerItemsDelTextoComprobante,
  extraerSugerenciaComprobante,
  segmentarComprobantesDesdeTexto,
} from "./extraer-lineas-comprobante";
import { normalizarTextoExtraidoPdf } from "@/lib/pdf/extract-text";

/** Texto típico pdf-parse de factura Dux (Membranex / Ferretería Dany). */
const TEXTO_MEMBRANEX = `
FACTURA
Nº 00007-00002019
FECHA: 25/03/2026
SUBTOTAL:$3.719,01
Generado por www.duxsoftware.com.ar
Descripción

Cant.Precio Uni.%
Desc
Sub Total %
IVA
Sub Total c/
IVA
BOTON CONCAVO DEALER 420233 332213
1,003.719,010,003.719,0121,004.500,00
`.trim();

describe("extraer-lineas-comprobante", () => {
  it("Dux Factura A: descripción + código alfanum. en línea aparte (F045 / Membranex)", () => {
    const texto = `
FACTURA
Generado por www.duxsoftware.com.ar
Descripción
AKAI LAMPARA DE LED ALTA POTENCIA 35W. E27 L/D 7558
3,004.958,680,0014.876,0321,0018.000,00
DISCO DE CORTE METAL TYROLIT SECUR DE 178 X 1,6 MM. PLANO
F045
25,004.049,590,00101.239,6721,00122.500,00
`.trim();
    const items = extraerItemsDelTextoComprobante(texto);
    const disco = items.find((it) => it.descripcion.includes("TYROLIT"));
    expect(disco).toBeDefined();
    expect(disco!.descripcion).toContain("F045");
    expect(disco!.cantidad).toBe(25);
    // Subtotal c/IVA → precio unitario efectivo (122.500 / 25), coherente con Factura A Dux.
    expect(disco!.precioUnitario).toBeCloseTo(4900, 1);
    expect(items.length).toBeGreaterThanOrEqual(2);
  });

  it("extrae ítem Dux con columna % IVA (5 montos tras cantidad)", () => {
    const items = extraerItemsDelTextoComprobante(TEXTO_MEMBRANEX);
    expect(items).toHaveLength(1);
    expect(items[0]!.descripcion).toContain("BOTON CONCAVO");
    expect(items[0]!.cantidad).toBe(1);
    expect(items[0]!.precioUnitario).toBeDefined();
  });

  it("segmenta por Nº y conserva texto con ítems", () => {
    const segs = segmentarComprobantesDesdeTexto(TEXTO_MEMBRANEX);
    expect(segs.length).toBeGreaterThanOrEqual(1);
    const items = extraerItemsDelTextoComprobante(segs[0]!.texto);
    expect(items.length).toBeGreaterThanOrEqual(1);
  });

  it("en Dux toma solo la descripción inmediata para evitar fusionar ítems", () => {
    const texto = `
FACTURA
Descripción
TORNILLO AUTOPERFORANTE FLANGEADA AGUJA [01] 08 X 1/2
MOSQUETON 5 X 50 MM BLN-MOS02
60,00500,000,0030.000,00
`.trim();
    const items = extraerItemsDelTextoComprobante(texto);
    expect(items).toHaveLength(1);
    expect(items[0]!.descripcion).toBe("MOSQUETON 5 X 50 MM BLN-MOS02");
    expect(items[0]!.cantidad).toBe(60);
  });

  it("Dux: descripción larga + código en línea aparte antes de importes pegados (TERSEN / pdf-parse)", () => {
    const texto = `
FACTURA
Descripción
LIJA AL AGUA [GRANO 150] X 25 UNI BREMEN 7567
7,00900,000,006.300,00
TERSEN LATEX ACRILICO EXTERIOR/INTERIOR X 10 LTS ***AHORA SUBMARCA TERSEN***
3568
1,0096.600,000,0096.600,00
REMOTUTTO REMOVEDOR GEL 1 KG 1015
1,0011.550,000,0011.550,00
`.trim();
    const items = extraerItemsDelTextoComprobante(texto);
    const tersen = items.find((it) => it.descripcion.includes("TERSEN"));
    expect(tersen).toBeDefined();
    expect(tersen!.descripcion).toContain("3568");
    expect(tersen!.cantidad).toBe(1);
    expect(tersen!.precioUnitario).toBe(96600);
    expect(items.length).toBeGreaterThanOrEqual(3);
  });

  it("mismo ítem en dos comprobantes en un texto: no colapsar (varios Nº en el mismo PDF)", () => {
    const texto = `
Generado por www.duxsoftware.com.ar
Nº 00007-00004636
FECHA: 16/03/2026
Descripción
MISMO PRODUCTO PRUEBA 999001
1,00100,000,00100,00
Nº 00007-00004647
FECHA: 17/03/2026
Descripción
MISMO PRODUCTO PRUEBA 999001
1,00100,000,00100,00
`.trim();
    const items = extraerItemsDelTextoComprobante(texto);
    const mismo = items.filter((it) => it.descripcion.includes("MISMO PRODUCTO PRUEBA"));
    expect(mismo).toHaveLength(2);
    expect(mismo[0]!.cantidad).toBe(1);
    expect(mismo[1]!.cantidad).toBe(1);
  });

  it("Dux: cantidad con miles (1.000,00) + descripción con / y comillas (Ferretería Dany)", () => {
    const texto = `
COMPROBANTE
Descripción
CADENA PAT.GALVANIZADA 30(16X12MM)X KG 5231
1,2014.600,000,0017.520,00
TORNILLO AUTOPERFORANTE FLANGEADA AGUJA [01] 08 X 1/2" TFA08013
1.000,0020,000,0020.000,00
MOSQUETON 5 X 50 MM BLN-MOS02
60,00500,000,0030.000,00
`.trim();
    const items = extraerItemsDelTextoComprobante(texto);
    const tornillo = items.find((it) => it.descripcion.includes("TORNILLO"));
    expect(tornillo).toBeDefined();
    expect(tornillo!.cantidad).toBe(1000);
    expect(tornillo!.precioUnitario).toBe(20);
    expect(tornillo!.descripcion).toContain("1/2");
  });

  it("Dux: descripción en dos líneas (cola corta bajo la línea de importes)", () => {
    const texto = `
Descripción
PINTURA AEROSOL DOBLE A X 350ML COLORES VARIOS DAA0250
1,006.600,000,006.600,00
ROLLO CINTA EMBALAR INCOLORA 48MM X 50MT TOP VALUE EMTOP EMPN1H05 ET-
EMPN1H05
1,001.650,000,001.650,00
`.trim();
    const items = extraerItemsDelTextoComprobante(texto);
    const rollo = items.find((it) => it.descripcion.includes("ROLLO CINTA"));
    expect(rollo).toBeDefined();
    expect(rollo!.descripcion).toContain("EMPN1H05");
    expect(rollo!.descripcion).toContain("ET-");
    expect(rollo!.cantidad).toBe(1);
    expect(rollo!.precioUnitario).toBe(1650);
    const pintura = items.find((it) => it.descripcion.includes("PINTURA AEROSOL"));
    expect(pintura).toBeDefined();
    expect(pintura!.precioUnitario).toBe(6600);
  });

  it("Dux: descripción multilínea con caracteres especiales (/// ® \" )", () => {
    const texto = `
Descripción
SUSTITUIR POR 7455 [BLISTER 5 UNID] /// ANTES BOQUILLA MAGNETICA WEMBLEY® 7/16" X
65MM 5919
1,002.350,000,002.350,00
ARANDELAS CHAPISTAS GALV. 5/16 X KG. 20
1,005.000,000,005.000,00
`.trim();
    const items = extraerItemsDelTextoComprobante(texto);
    const boq = items.find((it) => it.descripcion.includes("BOQUILLA"));
    expect(boq).toBeDefined();
    expect(boq!.descripcion).toContain("65MM");
    expect(boq!.descripcion).toContain("///");
    expect(boq!.cantidad).toBe(1);
    expect(boq!.precioUnitario).toBe(2350);
  });

  it("Dux: descripción solo 3 dígitos (460 / 422) como en PDF multi-comprobante", () => {
    const texto = `
Nº 00007-00004912
FECHA: 06/04/2026
Descripción
Sub Total
460
1,008.750,000,008.750,00
422
4,007.600,000,0030.400,00
`.trim();
    const items = extraerItemsDelTextoComprobante(texto);
    const c460 = items.find((it) => it.descripcion === "460");
    const c422 = items.find((it) => it.descripcion === "422");
    expect(c460).toBeDefined();
    expect(c460!.cantidad).toBe(1);
    expect(c460!.precioUnitario).toBe(8750);
    expect(c422).toBeDefined();
    expect(c422!.cantidad).toBe(4);
    expect(c422!.precioUnitario).toBe(7600);
  });

  it("Dux: ítem cuya descripción es solo código numérico (10100)", () => {
    const texto = `
COMPROBANTE
Descripción
10100
1,003.800,000,003.800,00
ARANDELA PLANA GALVA. 3/8 122G000000F0000
1,001.400,000,001.400,00
`.trim();
    const items = extraerItemsDelTextoComprobante(texto);
    const solo = items.find((it) => it.descripcion.trim() === "10100");
    expect(solo).toBeDefined();
    expect(solo!.cantidad).toBe(1);
    expect(solo!.precioUnitario).toBe(3800);
    expect(items.some((it) => it.descripcion.includes("ARANDELA"))).toBe(true);
  });

  it("Factura A: misma línea de importes con espacios entre columnas (pdf-parse típico)", () => {
    const texto = `
MARTILLO GALPONERO (MANGO FIBRA+TPR) 16 OZ PROFESIONAL
BREMEN® 4692
1,00 14.380,17 0,00 14.380,17 21,00 17.400,00
`.trim();
    const items = extraerItemsDelTextoComprobante(texto);
    expect(items).toHaveLength(1);
    expect(items[0]!.descripcion).toMatch(/MARTILLO/i);
    expect(items[0]!.descripcion).toMatch(/BREMEN/i);
    expect(items[0]!.cantidad).toBe(1);
  });

  it("Factura A: U+202F entre columnas y fila de importes en dos líneas (pdf)", () => {
    const texto = `
IVA
Sub Total c/
IVA
MARTILLO GALPONERO (MANGO FIBRA+TPR) 16 OZ PROFESIONAL
BREMEN® 4692
1,00\u202F14.380,17\u202F0,00\u202F14.380,17\u202F21,00\u202F17.400,00
`.trim();
    const items = extraerItemsDelTextoComprobante(texto);
    const martillo = items.find((it) => it.descripcion.includes("MARTILLO"));
    expect(martillo).toBeDefined();
    expect(martillo!.precioUnitario).toBeCloseTo(17400, 1);
    const partido = `
MARTILLO GALPONERO (MANGO FIBRA+TPR) 16 OZ PROFESIONAL
BREMEN® 4692
1,00 14.380,17 0,00 14.380,17
21,00 17.400,00
`.trim();
    const items2 = extraerItemsDelTextoComprobante(partido);
    expect(items2).toHaveLength(1);
    expect(items2[0]!.descripcion).toMatch(/MARTILLO/i);
    expect(items2[0]!.precioUnitario).toBeCloseTo(17400, 1);
  });

  it("Factura A Ferretería Dany: martillo dos líneas + IVA (5 montos); línea extra «Descripción» no anula 1.er ítem", () => {
    const texto = `
FACTURA
Nº 00007-00002194
FECHA: 17/04/2026
Descripción
Descripción
IVA
Sub Total c/
IVA
MARTILLO GALPONERO (MANGO FIBRA+TPR) 16 OZ PROFESIONAL
BREMEN® 4692
1,0014.380,170,0014.380,1721,0017.400,00
CRIQUE BOTELLA 2 TN WEMBLEY® 8117
1,0032.561,980,0032.561,9821,0039.400,00
`.trim();
    const items = extraerItemsDelTextoComprobante(texto);
    const martillo = items.find((it) => it.descripcion.includes("MARTILLO"));
    expect(martillo).toBeDefined();
    expect(martillo!.descripcion).toMatch(/BREMEN/i);
    expect(martillo!.cantidad).toBe(1);
    /** Precio unitario efectivo desde subtotal c/ IVA (Factura A), coherente con el resto de tests Dux. */
    expect(martillo!.precioUnitario).toBeCloseTo(17400, 1);
    const cric = items.find((it) => it.descripcion.includes("CRIQUE"));
    expect(cric).toBeDefined();
    expect(items.length).toBeGreaterThanOrEqual(2);
  });

  it("Dux: no confundir DESCARGA… con encabezado «Desc» (Ferretería Dany)", () => {
    const texto = `
COMPROBANTE
Nº 00007-00004774
Generado por www.duxsoftware.com.ar
Descripción
ARTICULO 42000 VALVULA ENTRADA AGUA IDEAL MOTTA 332205
1,009.750,000,009.750,00
DESCARGA APOYO TIPO ROCA NACIONAL 332062
1,0015.600,000,0015.600,00
`.trim();
    const items = extraerItemsDelTextoComprobante(texto);
    const descarga = items.find((it) => it.descripcion.includes("DESCARGA"));
    expect(descarga).toBeDefined();
    expect(descarga!.precioUnitario).toBe(15600);
    expect(items.length).toBeGreaterThanOrEqual(2);
  });

  it("PDF real Comprobante Dany multi-página: ítems 460 y 422", async () => {
    const path = "C:/Users/ferre/Downloads/Comprobante.7159526418649688829.pdf";
    let buf: Buffer;
    try {
      buf = readFileSync(path);
    } catch {
      return;
    }
    const data = await pdfParse(buf);
    const texto = normalizarTextoExtraidoPdf(typeof data.text === "string" ? data.text : "");
    const items = extraerItemsDelTextoComprobante(texto);
    expect(items.some((it) => it.descripcion === "460")).toBe(true);
    expect(items.some((it) => it.descripcion === "422")).toBe(true);
  });

  it("PDF real Membranex (Downloads): al menos un ítem", async () => {
    const path = "C:/Users/ferre/Downloads/FacturaMEMBRANEXSAA00007000020197624278981267954302 (1).pdf";
    let buf: Buffer;
    try {
      buf = readFileSync(path);
    } catch {
      return;
    }
    const data = await pdfParse(buf);
    const texto = normalizarTextoExtraidoPdf(typeof data.text === "string" ? data.text : "");
    const segs = segmentarComprobantesDesdeTexto(texto);
    const itemsSeg = extraerItemsDeTramoComprobante(segs[0]!.texto);
    const itemsFull = extraerItemsDelTextoComprobante(texto);
    expect(itemsFull.length).toBeGreaterThan(0);
    expect(itemsSeg.length).toBeGreaterThan(0);
  });

  it("Dux: renglones con descripción + código + importes todo pegado (Orlandi / pdf-parse)", () => {
    const texto = `
COMPROBANTE
N°: 00006-00000787
FECHA: 03/11/2026
DescripciónCant.P. Unit.
%
Desc.
Subtotal
CAÑO PN20 20MM REDECO 1340126,006.550,000,0039.300,00
TEE FUSION NORMAL 20 REDECO 381041,00500,000,00500,00
CODO FUSION 20 RH 1/2 REDECO 381442,002.650,000,005.300,00
CODO FUSION NORMAL 20 A 90 REDECO 3809215,00400,000,006.000,00
UNION FUSION NORMAL 20 REDECO 380986,00300,000,001.800,00
TACSA CINTA DE ALUMINIO X 25 MTS. 8751,0011.450,000,0011.450,00
GRAMPA 1/2 OMEGA 1/2 21400910,00200,000,002.000,00
SX 6 EN BALDE 61628310,0045,000,00450,00
TORNILLO AUTOP. R. ANCHA PUNTA AGUJA 6 X 1 1/4" CAJA X 500 U. / (NEBRASKA)
NETMRG06032
10,0025,000,00250,00
PRECINTO TACSA 400 X 7.6 MM NEGRO 2169030,00250,000,007.500,00
TUBO H 20 X 3/4 ACQUA SYSTEM 360571,006.200,000,006.200,00
FLOTANTE CON BOYA 1/2 CON CUERPO DE RESINA Y VARILLA BRONCE RAO 4508231,0016.300,000,0016.300,00
SUBTOTAL:$ 97.050,00
DESCUENTO:$ 0,00
TOTAL:$ 97.050,00
`.trim();
    const items = extraerItemsDelTextoComprobante(texto, { catalogoProductos: null });
    expect(items).toHaveLength(12);
    expect(items[0]).toMatchObject({
      descripcion: "CAÑO PN20 20MM REDECO 134012",
      cantidad: 6,
      precioUnitario: 6550,
    });
    const codo90 = items.find((it) => it.descripcion.includes("A 90"));
    expect(codo90).toMatchObject({ cantidad: 15, precioUnitario: 400 });
    const tornillo = items.find((it) => it.descripcion.startsWith("TORNILLO"));
    expect(tornillo!.descripcion).toBe(
      'TORNILLO AUTOP. R. ANCHA PUNTA AGUJA 6 X 1 1/4" CAJA X 500 U. / (NEBRASKA) NETMRG06032',
    );
    expect(tornillo).toMatchObject({ cantidad: 10, precioUnitario: 25 });
    const total = items.reduce((acc, it) => acc + it.cantidad * (it.precioUnitario ?? 0), 0);
    expect(total).toBeCloseTo(97050, 2);
  });

  it("Dux: renglones completos con espacios + ítem partido en dos líneas (Orlandi / pdfjs-dist)", () => {
    const texto = `
COMPROBANTE
N°: 00006-00000787
Descripción Cant. P. Unit.
%
Desc.
Subtotal
CAÑO PN20 20MM REDECO 134012 6,00 6.550,00 0,00 39.300,00
TEE FUSION NORMAL 20 REDECO 38104 1,00 500,00 0,00 500,00
SX 6 EN BALDE 616283 10,00 45,00 0,00 450,00
TORNILLO AUTOP. R. ANCHA PUNTA AGUJA 6 X 1 1/4" CAJA X 500 U. / (NEBRASKA)
NETMRG06032
10,00 25,00 0,00 250,00
PRECINTO TACSA 400 X 7.6 MM NEGRO 21690 30,00 250,00 0,00 7.500,00
SUBTOTAL: $ 47.800,00
`.trim();
    const items = extraerItemsDelTextoComprobante(texto, { catalogoProductos: null });
    expect(items.map((it) => it.descripcion)).toEqual([
      "CAÑO PN20 20MM REDECO 134012",
      "TEE FUSION NORMAL 20 REDECO 38104",
      "SX 6 EN BALDE 616283",
      'TORNILLO AUTOP. R. ANCHA PUNTA AGUJA 6 X 1 1/4" CAJA X 500 U. / (NEBRASKA) NETMRG06032',
      "PRECINTO TACSA 400 X 7.6 MM NEGRO 21690",
    ]);
    expect(items[3]).toMatchObject({ cantidad: 10, precioUnitario: 25 });
  });

  it("no toma 'Nº 40-4' de descripción como comprobante válido", () => {
    const texto = `
COMPROBANTE
Nº 00007-00005210
FECHA: 23/04/2026
PINCELETA DE CERDA BLANCA ESPECIAL Nº 40 - 4 P125 1,00 3.550,00 0,00 3.550,00
`.trim();
    const segs = segmentarComprobantesDesdeTexto(texto);
    expect(segs).toHaveLength(1);
    expect(segs[0]!.comprobante).toBe("00007-00005210");
    const suger = extraerSugerenciaComprobante(texto);
    expect(suger).not.toBe("40-4");
  });
});

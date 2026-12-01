import { PDFDocument, rgb } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
// A Unicode font is embedded so non-Latin text (e.g. Cyrillic) can be printed;
// the built-in PDF fonts only cover Latin-1.
import fontUrl from "dejavu-fonts-ttf/ttf/DejaVuSans.ttf?url";

/** The static PDF, served from public/. */
const TEMPLATE_URL = `${import.meta.env.BASE_URL}template-2005-2026.pdf`;

/** Where the text goes on the first page, in PDF points from the bottom-left corner. */
const TEXT_POSITION = { x: 72, y: 700 };
const FONT_SIZE = 9;
const LINE_HEIGHT = 13;
const MAX_WIDTH = 450;

async function fetchBytes(url: string): Promise<ArrayBuffer> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
  }
  return response.arrayBuffer();
}

/** Downloads the template PDF, prints `text` (may be multi-line) on its first page and returns the new PDF. */
export async function fillPdf(text: string): Promise<Uint8Array> {
  const [templateBytes, fontBytes] = await Promise.all([
    fetchBytes(TEMPLATE_URL),
    fetchBytes(fontUrl),
  ]);

  const pdf = await PDFDocument.load(templateBytes);
  pdf.registerFontkit(fontkit);
  const font = await pdf.embedFont(fontBytes, { subset: true });

  pdf.getPage(0).drawText(text, {
    ...TEXT_POSITION,
    size: FONT_SIZE,
    lineHeight: LINE_HEIGHT,
    maxWidth: MAX_WIDTH,
    font,
    color: rgb(0, 0, 0),
  });

  return pdf.save();
}

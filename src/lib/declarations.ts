import { LAYOUT_22G } from "../layout22g";
import { LAYOUT_22V } from "../layout22v";
import type { Layout } from "../pdfLayout";

/** The tax year both template declarations are issued for. */
export const TAX_YEAR = 2026;

/** The two declarations: чл. 22в (Образец 2005) and чл. 22г (Образец 2006). */
export type DeclarationKind = "22v" | "22g";

export interface Declaration {
  kind: DeclarationKind;
  /** Name of the declaration in the picker. */
  title: string;
  /** The legal basis and form number, shown under the title. */
  article: string;
  /** Short name used in the page header. */
  subtitle: string;
  /** Where each value goes on the template PDF. */
  layout: Layout;
  /** Name of the downloaded file. */
  fileName: string;
  /** A child table is printed on the template for each child, so it limits their number. */
  maxChildren: number;
  /** Whether the children are required to have a disability (50% or more). */
  forDisabledChildren: boolean;
  /** т. 5 of the declaration, worded as in the template. */
  otherParentStatement: string;
  /** Extra information shown at the top of the form, if any. */
  info?: string;
}

const otherParentCondition = `другият родител, съответно другият приемен родител, близък или роднина, няма да ползва намалението за ${TAX_YEAR} г.`;

export const DECLARATIONS: Readonly<Record<DeclarationKind, Declaration>> = {
  "22v": {
    kind: "22v",
    title: "Декларация за деца",
    article: `По чл. 22в, ал. 8 от ЗДДФЛ (образец 2005) - за ${TAX_YEAR} г.`,
    subtitle: "Декларация по чл. 22в от ЗДДФЛ",
    layout: LAYOUT_22V,
    fileName: "deklaracia-chl-22v.pdf",
    maxChildren: LAYOUT_22V.childTables.length,
    forDisabledChildren: false,
    otherParentStatement: `Известно ми е, че мога да ползвам данъчното облекчение за деца по чл. 22в от ЗДДФЛ, при условие че ${otherParentCondition}`,
  },
  "22g": {
    kind: "22g",
    title: "Декларация за деца с увреждания",
    article: `По чл. 22г, ал. 7 от ЗДДФЛ (образец 2006) - за ${TAX_YEAR} г.`,
    subtitle: "Декларация по чл. 22г от ЗДДФЛ за деца с увреждания",
    layout: LAYOUT_22G,
    fileName: "deklaracia-chl-22g.pdf",
    maxChildren: LAYOUT_22G.childTables.length,
    forDisabledChildren: true,
    otherParentStatement: `Известно ми е, че данъчното облекчение за деца с увреждания по чл. 22г от ЗДДФЛ се ползва, при условие че ${otherParentCondition}`,
    info: "Родителите на деца с увреждания имат право да ползват и „Данъчно облекчение за деца“ – за целта е нужно да попълните и подадете на работодателя си общо две декларации: тази и „Декларация за деца“.",
  },
};

export const DECLARATION_LIST: readonly Declaration[] = [DECLARATIONS["22v"], DECLARATIONS["22g"]];

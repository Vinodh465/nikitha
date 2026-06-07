import { Injectable } from '@angular/core';
import { Observable, map, catchError, of, forkJoin } from 'rxjs';
import { SoapService } from './soap.service';
import { FinancialService } from './financial.service';
import { InquiryItem, LodItem, PaymentItem, FinanceOverview } from '../models/api.model';

/** Helper: get first non-empty text content from a list of tag names within an element */
function tagVal(el: Element, ...tags: string[]): string {
  for (const tag of tags) {
    const node = el.getElementsByTagName(tag)[0];
    if (node && node.textContent && node.textContent.trim()) {
      return node.textContent.trim();
    }
  }
  return '';
}

/** Helper: parse table rows from doc with multiple fallback row tags */
function parseRows(doc: Document, ...rowTags: string[]): Element[] {
  for (const tag of rowTags) {
    const found = doc.getElementsByTagName(tag);
    if (found.length > 0) {
      return Array.from(found);
    }
  }
  return [];
}

/**
 * Auto-discover rows: find the deepest repeated elements that contain
 * multiple child elements. This catches any SAP response format.
 */
function autoDiscoverRows(doc: Document): Element[] {
  const all = doc.getElementsByTagName('*');
  const parentCounts = new Map<Element, number>();

  // Count how many element-children each parent has
  for (let i = 0; i < all.length; i++) {
    const parent = all[i].parentElement;
    if (parent) {
      parentCounts.set(parent, (parentCounts.get(parent) || 0) + 1);
    }
  }

  // Find the most repeated parent tag (the "row" container)
  let bestTag = '';
  let bestCount = 0;
  const tagCounts = new Map<string, number>();

  for (let i = 0; i < all.length; i++) {
    const el = all[i];
    // A "row" element should have multiple child elements (fields)
    const childElements = Array.from(el.children);
    if (childElements.length >= 2) {
      const localName = el.localName || el.tagName;
      tagCounts.set(localName, (tagCounts.get(localName) || 0) + 1);
    }
  }

  tagCounts.forEach((count, tag) => {
    // Skip envelope/body/header level tags
    const upper = tag.toUpperCase();
    if (['ENVELOPE', 'BODY', 'HEADER', 'FAULT'].some(skip => upper.includes(skip))) return;
    if (count > bestCount) {
      bestCount = count;
      bestTag = tag;
    }
  });

  if (bestTag && bestCount >= 1) {
    const found = doc.getElementsByTagName(bestTag);
    return Array.from(found);
  }

  return [];
}

/**
 * Extract all direct child text values from an element as a key-value map.
 * This captures every field SAP returns, regardless of naming.
 */
function extractAllFields(el: Element): Record<string, string> {
  const fields: Record<string, string> = {};
  for (let i = 0; i < el.children.length; i++) {
    const child = el.children[i];
    const key = (child.localName || child.tagName || '').toUpperCase();
    const value = child.textContent?.trim() || '';
    if (key && value) {
      fields[key] = value;
    }
  }
  return fields;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  constructor(
    private soap: SoapService,
    private financialSvc: FinancialService
  ) {}

  getInquiries(kunnr: string): Observable<InquiryItem[]> {
    return this.soap.call('inquiry', 'ZFM_SD_INQUIRY_FINAL_093', { P_CUST_ID: kunnr }).pipe(
      map(doc => {
        console.log('[ApiService.getInquiries] Full XML:', new XMLSerializer().serializeToString(doc));

        // Check for SAP-level error status (WG_STATUS = 'E')
        const wgStatus = tagVal(doc.documentElement, 'WG_STATUS');
        const wgMessage = tagVal(doc.documentElement, 'WG_MESSAGE');
        if (wgStatus === 'E' && wgMessage) {
          throw new Error(wgMessage);
        }

        // Try known row tags first, then auto-discover
        let rows = parseRows(doc, 'item', 'ET_INQ', 'ET_INQUIRY', 'ET_DATA', 'T_VBAP', 'INQ', 'row', 'record', 'INQUIRY');
        if (rows.length === 0) {
          console.warn('[ApiService.getInquiries] No known row tags found, auto-discovering...');
          rows = autoDiscoverRows(doc);
          console.log('[ApiService.getInquiries] Auto-discovered', rows.length, 'rows');
        }

        // Log first row's fields for debugging
        if (rows.length > 0) {
          const sampleFields = extractAllFields(rows[0]);
          console.log('[ApiService.getInquiries] Sample row fields:', sampleFields);
        }

        return rows
          .map(el => {
            const allFields = extractAllFields(el);

            return {
              inquiryNumber: tagVal(el, 'VBELN', 'VBELN_VA', 'INQUIRY', 'AUFNR', 'BELNR', 'INQ_NO', 'INQUIRY_NO'),
              date: tagVal(el, 'AUDAT', 'ERDAT', 'ANGDT', 'DATE', 'BLDAT', 'BUDAT', 'CREATION_DATE', 'DOC_DATE'),
              amount: tagVal(el, 'NETWR', 'NETTO', 'KWMENG', 'AMOUNT', 'WRBTR', 'BRUTTO', 'NET_VALUE', 'VALUE'),
              currency: tagVal(el, 'WAERK', 'WAERS', 'CURRENCY', 'CURR'),
              status: tagVal(el, 'GBSTK', 'STATUS', 'ABGST', 'FKSTK', 'BEARG', 'RFSTK', 'STAT', 'DOC_STATUS', 'VBTYP'),
              docType: tagVal(el, 'AUART', 'DOC_TYPE', 'TYPE', 'BSART'),
              material: tagVal(el, 'MATNR', 'MATERIAL', 'MAT_NO', 'PRODUCT'),
              materialDesc: tagVal(el, 'ARKTX', 'MAKTX', 'MATERIAL_DESC', 'MAT_DESC', 'DESCRIPTION', 'SHORT_TEXT'),
              quantity: tagVal(el, 'KWMENG', 'MENGE', 'QTY', 'QUANTITY', 'ZMENG'),
              unit: tagVal(el, 'VRKME', 'MEINS', 'UNIT', 'SALES_UNIT', 'UOM'),
              customerPO: tagVal(el, 'BSTNK', 'BSTKD', 'PO_NUMBER', 'CUST_PO', 'IHREZ'),
              extras: allFields,
            } as InquiryItem;
          })
          .filter(i => i.inquiryNumber);
      })
    );
  }

  getDeliveries(kunnr: string): Observable<LodItem[]> {
    return this.soap.call('lod', 'ZFM_SD_DELIVERY_FINAL_093', { IT_DELIVERY: '', P_CUST_ID: kunnr }).pipe(
      map(doc => {
        console.log('[ApiService.getDeliveries] Full XML:', new XMLSerializer().serializeToString(doc));

        // Check for SAP-level error status (WG_STATUS = 'E')
        const wgStatus = tagVal(doc.documentElement, 'WG_STATUS');
        const wgMessage = tagVal(doc.documentElement, 'WG_MESSAGE');
        if (wgStatus === 'E' && wgMessage) {
          throw new Error(wgMessage);
        }

        // Try known row tags first, then auto-discover
        let rows = parseRows(doc, 'item', 'ET_LOD', 'ET_DEL', 'ET_DELIVERY', 'ET_DATA', 'T_LIKP', 'DELIVERY', 'row', 'record');
        if (rows.length === 0) {
          console.warn('[ApiService.getDeliveries] No known row tags found, auto-discovering...');
          rows = autoDiscoverRows(doc);
          console.log('[ApiService.getDeliveries] Auto-discovered', rows.length, 'rows');
        }

        // Log first row's fields for debugging
        if (rows.length > 0) {
          const sampleFields = extractAllFields(rows[0]);
          console.log('[ApiService.getDeliveries] Sample row fields:', sampleFields);
        }

        return rows
          .map(el => {
            const allFields = extractAllFields(el);

            return {
              deliveryNumber: tagVal(el, 'VBELN', 'VBELN_VL', 'DELIVERY', 'LIPS_VBELN', 'BELNR', 'DEL_NO', 'DELIVERY_NO'),
              deliveryDate: tagVal(el, 'LFDAT', 'WADAT', 'WADAT_IST', 'DATE', 'BLDAT', 'BUDAT', 'ERDAT', 'DEL_DATE', 'DELIVERY_DATE'),
              deliveryType: tagVal(el, 'LFART', 'VBTYP', 'TYPE', 'LFART_E', 'MVGR1', 'DEL_TYPE', 'DELIVERY_TYPE', 'DEL_TYP'),
              refSalesOrder: tagVal(el, 'VGBEL', 'AUBEL', 'SALES_ORDER', 'VBELN_VA', 'VBELV', 'REF_ORDER', 'SO_NUMBER', 'REF_DOC'),
              material: tagVal(el, 'MATNR', 'MATERIAL', 'MAT_NO', 'PRODUCT'),
              materialDesc: tagVal(el, 'ARKTX', 'MAKTX', 'MATERIAL_DESC', 'MAT_DESC', 'DESCRIPTION', 'SHORT_TEXT', 'MAT_DES'),
              quantity: tagVal(el, 'LFIMG', 'LGMNG', 'MENGE', 'QTY', 'QUANTITY', 'DEL_QTY'),
              unit: tagVal(el, 'VRKME', 'MEINS', 'UNIT', 'SALES_UNIT', 'UOM', 'S_UNIT'),
              shipToParty: tagVal(el, 'KUNNR', 'KUNWE', 'SHIP_TO', 'KUNAG', 'PARTNER', 'CUST_ID'),
              actualGoodsIssueDate: tagVal(el, 'WADAT_IST', 'WADAT', 'GI_DATE', 'GOODS_ISSUE_DATE', 'ACTUAL_GI'),
              extras: allFields,
            } as LodItem;
          })
          .filter(i => i.deliveryNumber);
      })
    );
  }

  getPayments(kunnr: string): Observable<PaymentItem[]> {
    return this.soap.call('payment', 'Z_CP_902095_PAY_FM', { I_KUNNR: kunnr }).pipe(
      map(doc => {
        console.log('[ApiService.getPayments] XML:', new XMLSerializer().serializeToString(doc));
        const rows = parseRows(doc, 'item', 'ET_PAY', 'ET_BSID', 'PAYMENT', 'T_BSAK', 'row', 'record');
        return rows
          .map(el => ({
            docNumber: tagVal(el, 'BELNR', 'BELNR_D', 'DOC_NO', 'INVOICE', 'XBLNR', 'VBELN'),
            date: tagVal(el, 'BUDAT', 'BLDAT', 'ZFBDT', 'DATE', 'AUGDT', 'CPUDT'),
            amount: tagVal(el, 'WRBTR', 'DMBTR', 'AMOUNT', 'NETWR', 'HWBAS', 'FWBAS'),
            status: tagVal(el, 'STATUS', 'AUGST', 'LIFNR', 'AUGDT', 'UMSKS'),
          }))
          .filter(i => i.docNumber);
      })
    );
  }

  /**
   * Finance Overview: Try the dedicated fi_ov API first.
   * If it fails (SOAP fault / 500), fall back to computing from FI invoices.
   */
  getFinanceOverview(kunnr: string): Observable<FinanceOverview> {
    return this.soap.call('fi_ov', 'Z_CP_902095_FI_OV_FM', { I_KUNNR: kunnr }).pipe(
      map(doc => {
        console.log('[ApiService.getFinanceOverview] XML:', new XMLSerializer().serializeToString(doc));

        // Try every possible top-level wrapper element
        const data =
          doc.getElementsByTagName('E_DATA')[0] ||
          doc.getElementsByTagName('ET_DATA')[0] ||
          doc.getElementsByTagName('T_DATA')[0] ||
          doc.getElementsByTagName('E_OV')[0] ||
          doc.documentElement;

        const overview: FinanceOverview = {
          totalInvoiceAmount: tagVal(data as Element, 'TOTAL_INVOICE', 'INV_AMOUNT', 'FKSTO', 'NETWR', 'TOTAL_AMT', 'ZINVOICE'),
          totalPaid: tagVal(data as Element, 'TOTAL_PAID', 'PAID_AMOUNT', 'PAYED', 'ZPAID', 'TOTAL_PAY', 'BEZAHLT'),
          totalOutstanding: tagVal(data as Element, 'TOTAL_OUTSTANDING', 'OUT_AMOUNT', 'OFFEN', 'ZOPEN', 'OPENBETRAG', 'RESTBETRAG'),
          totalCredit: tagVal(data as Element, 'TOTAL_CREDIT', 'CREDIT_AMOUNT', 'ZCREDIT', 'GUTSCHR', 'CREDIT', 'HABENBETRAG'),
        };

        // If fi_ov returned nothing useful, throw to trigger fallback
        const hasData = Object.values(overview).some(v => v && v !== '0');
        if (!hasData) {
          throw new Error('FI_OV_EMPTY');
        }

        return overview;
      }),
      catchError(err => {
        console.warn('[ApiService.getFinanceOverview] fi_ov API failed, falling back to FI computation:', err.message);
        // Fallback: compute totals from the FI Invoices API
        return this.financialSvc.getFinancialData(kunnr).pipe(
          map(items => {
            const total = items.reduce((sum, i) => sum + (parseFloat(i.amount) || 0), 0);
            const overdue = items.filter(i => parseInt(i.aging || '0') > 0)
                                 .reduce((sum, i) => sum + (parseFloat(i.amount) || 0), 0);
            const paid = total - overdue;
            const credit = items
              .filter(i => (i.type || '').toUpperCase() === 'KG' || (i.type || '').toUpperCase() === 'G2')
              .reduce((sum, i) => sum + (parseFloat(i.amount) || 0), 0);

            return {
              totalInvoiceAmount: total.toFixed(2),
              totalPaid: paid > 0 ? paid.toFixed(2) : '0.00',
              totalOutstanding: overdue.toFixed(2),
              totalCredit: credit.toFixed(2),
            } as FinanceOverview;
          })
        );
      })
    );
  }
}

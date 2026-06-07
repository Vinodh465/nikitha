export interface InquiryItem {
  inquiryNumber: string;
  date: string;
  amount: string;
  currency: string;
  status: string;
  docType: string;
  material: string;
  materialDesc: string;
  quantity: string;
  unit: string;
  customerPO: string;
  /** Catch-all for any extra fields returned by the backend */
  extras: Record<string, string>;
}

export interface LodItem {
  deliveryNumber: string;
  deliveryDate: string;
  deliveryType: string;
  refSalesOrder: string;
  material: string;
  materialDesc: string;
  quantity: string;
  unit: string;
  shipToParty: string;
  actualGoodsIssueDate: string;
  /** Catch-all for any extra fields returned by the backend */
  extras: Record<string, string>;
}

export interface PaymentItem {
  docNumber: string;
  date: string;
  amount: string;
  status: string;
}

export interface FinanceOverview {
  totalInvoiceAmount: string;
  totalPaid: string;
  totalOutstanding: string;
  totalCredit: string;
}

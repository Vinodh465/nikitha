import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';
import { InquiryItem } from '../../../core/models/api.model';
import { TrimZeroPipe } from '../../../shared/pipes/trim-zero.pipe';

@Component({
  selector: 'app-inquiry',
  standalone: true,
  imports: [CommonModule, FormsModule, TrimZeroPipe],
  template: `
    <div class="page">
      <div class="page-header">
        <div>
          <h1 class="page-title">Customer <span class="accent">Inquiries</span></h1>
          <p class="page-desc">Track all your pending and completed inquiries</p>
        </div>
        <button class="refresh-btn" (click)="loadData()" [disabled]="loading()">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 4v6h-6M1 20v-6h6"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>
          Refresh
        </button>
      </div>

      <!-- Loading -->
      <div class="sk-wrap" *ngIf="loading()">
        <div class="sk-row" *ngFor="let x of [1,2,3,4,5]">
          <div class="sk w-20"></div><div class="sk w-15"></div><div class="sk w-15"></div><div class="sk w-10"></div><div class="sk w-15"></div><div class="sk w-10"></div>
        </div>
      </div>

      <!-- Error -->
      <div class="err-box" *ngIf="error() && !loading()">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
        <div><strong>Failed to load inquiries</strong><p>{{ friendly(error()) }}</p></div>
        <button class="retry" (click)="loadData()">Retry</button>
      </div>

      <!-- Table -->
      <div class="table-card" *ngIf="!loading() && !error()">
        <div class="toolbar">
          <div class="search-box">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input type="text" placeholder="Search inquiries..." [(ngModel)]="q" (ngModelChange)="filter()"/>
            <button class="x-btn" *ngIf="q" (click)="q=''; filter()">✕</button>
          </div>
          <span class="count">Showing {{ pageStart() }} - {{ pageEnd() }} of {{ shown().length }} {{ q ? '(filtered)' : 'records' }}</span>
        </div>
        <div class="tw">
          <table class="dt" *ngIf="page().length > 0">
            <thead>
              <tr>
                <th>Inquiry No.</th>
                <th>Date</th>
                <th *ngIf="hasCol('docType')">Doc Type</th>
                <th *ngIf="hasCol('material')">Material</th>
                <th *ngIf="hasCol('materialDesc')">Description</th>
                <th *ngIf="hasCol('quantity')">Qty</th>
                <th *ngIf="hasCol('unit')">Unit</th>
                <th>Amount</th>
                <th *ngIf="hasCol('currency')">Currency</th>
                <th *ngIf="hasCol('customerPO')">Customer PO</th>
                <th>Status</th>
                <!-- Dynamic extra columns not already mapped -->
                <th *ngFor="let col of extraCols()">{{ formatColName(col) }}</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let i of page()">
                <td><span class="mono">{{ (i.inquiryNumber | trimZero) || '—' }}</span></td>
                <td>{{ fmtDate(i.date) }}</td>
                <td *ngIf="hasCol('docType')">{{ i.docType || '—' }}</td>
                <td *ngIf="hasCol('material')"><span class="mono soft">{{ (i.material | trimZero) || '—' }}</span></td>
                <td *ngIf="hasCol('materialDesc')">{{ i.materialDesc || '—' }}</td>
                <td *ngIf="hasCol('quantity')">{{ i.quantity || '—' }}</td>
                <td *ngIf="hasCol('unit')">{{ i.unit || '—' }}</td>
                <td><strong>{{ fmtAmt(i.amount) }}</strong></td>
                <td *ngIf="hasCol('currency')">{{ i.currency || '—' }}</td>
                <td *ngIf="hasCol('customerPO')"><span class="mono soft">{{ (i.customerPO | trimZero) || '—' }}</span></td>
                <td><span class="badge" [class]="statusCls(i.status)">{{ statusLabel(i.status) }}</span></td>
                <!-- Dynamic extra values -->
                <td *ngFor="let col of extraCols()">{{ (i.extras[col] | trimZero) || '—' }}</td>
              </tr>
            </tbody>
          </table>
          <div class="empty" *ngIf="page().length === 0">
            <p>{{ q ? 'No results match your search.' : 'No inquiry records found.' }}</p>
          </div>
        </div>
        <div class="pager" *ngIf="pages() > 1">
          <button class="pb" [disabled]="pgNum() === 1" (click)="setPg(pgNum()-1)">‹</button>
          <span>Page {{ pgNum() }} / {{ pages() }}</span>
          <button class="pb" [disabled]="pgNum() === pages()" (click)="setPg(pgNum()+1)">›</button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .page{display:flex;flex-direction:column;gap:20px}.page-header{display:flex;align-items:flex-start;justify-content:space-between;flex-wrap:wrap;gap:12px}.page-title{font-size:24px;font-weight:700;margin:0 0 4px}.accent{color:var(--accent-primary)}.page-desc{font-size:13px;color:var(--text-secondary);margin:0}
    .refresh-btn{display:flex;align-items:center;gap:6px;padding:8px 16px;background:var(--surface-glass);border:1px solid var(--surface-border);border-radius:8px;color:var(--text-primary);font-size:13px;cursor:pointer;transition:all 0.2s}.refresh-btn svg{width:14px;height:14px}.refresh-btn:hover:not(:disabled){border-color:var(--accent-primary);color:var(--accent-primary)}.refresh-btn:disabled{opacity:0.5;cursor:not-allowed}
    .sk-wrap{display:flex;flex-direction:column;gap:8px}.sk-row{display:flex;gap:12px;background:var(--surface-glass);padding:16px 20px;border-radius:12px;border:1px solid var(--surface-border)}.sk{height:14px;background:rgba(255,255,255,0.05);border-radius:4px;animation:shimmer 1.5s infinite}.w-20{width:20%}.w-15{width:15%}.w-10{width:10%}
    .err-box{display:flex;align-items:flex-start;gap:16px;padding:20px;background:rgba(239,68,68,0.08);border:1px solid rgba(239,68,68,0.25);border-radius:12px}.err-box svg{width:22px;height:22px;color:#f87171;flex-shrink:0;margin-top:2px}.err-box strong{display:block;color:#fca5a5;margin-bottom:4px}.err-box p{margin:0;font-size:13px;color:var(--text-secondary)}.retry{margin-left:auto;padding:8px 14px;background:var(--accent-primary);color:white;border:none;border-radius:8px;cursor:pointer;flex-shrink:0}
    .table-card{background:var(--surface-glass);border:1px solid var(--surface-border);border-radius:16px;overflow:hidden}.toolbar{display:flex;align-items:center;justify-content:space-between;padding:14px 18px;border-bottom:1px solid var(--surface-border);flex-wrap:wrap;gap:10px}.search-box{position:relative;display:flex;align-items:center}.search-box svg{position:absolute;left:10px;width:14px;height:14px;color:var(--text-muted)}.search-box input{padding:7px 30px 7px 32px;background:rgba(0,0,0,0.2);border:1px solid var(--surface-border);border-radius:8px;color:var(--text-primary);font-size:13px;outline:none;width:220px;transition:border-color 0.2s}.search-box input:focus{border-color:var(--accent-primary)}.x-btn{position:absolute;right:8px;background:none;border:none;color:var(--text-muted);cursor:pointer;font-size:11px}.count{font-size:12px;color:var(--text-secondary)}
    .tw{overflow-x:auto}.dt{width:100%;border-collapse:collapse}.dt th{padding:10px 18px;background:rgba(0,0,0,0.15);color:var(--text-secondary);font-size:11px;text-transform:uppercase;letter-spacing:0.05em;text-align:left;border-bottom:1px solid var(--surface-border);white-space:nowrap}.dt td{padding:12px 18px;font-size:13px;color:var(--text-primary);border-bottom:1px solid var(--surface-border);white-space:nowrap}.dt tr:last-child td{border-bottom:none}.dt tbody tr:hover{background:rgba(255,255,255,0.03)}
    .mono{font-family:monospace;font-weight:600;letter-spacing:0.05em}.mono.soft{font-weight:400;color:var(--text-secondary)}.badge{display:inline-block;padding:3px 10px;border-radius:6px;font-size:11px;font-weight:600}.badge-c{background:rgba(16,185,129,0.15);color:#34d399;border:1px solid rgba(16,185,129,0.3)}.badge-p{background:rgba(245,158,11,0.15);color:#fbbf24;border:1px solid rgba(245,158,11,0.3)}.badge-b{background:rgba(139,92,246,0.15);color:#a78bfa;border:1px solid rgba(139,92,246,0.3)}.badge-d{background:rgba(255,255,255,0.07);color:var(--text-secondary);border:1px solid var(--surface-border)}
    .empty{padding:40px;text-align:center;color:var(--text-secondary);font-size:14px}.pager{display:flex;align-items:center;justify-content:center;gap:12px;padding:12px;border-top:1px solid var(--surface-border);font-size:13px;color:var(--text-secondary)}.pb{width:30px;height:30px;border:1px solid var(--surface-border);border-radius:7px;background:rgba(0,0,0,0.2);color:var(--text-primary);font-size:15px;cursor:pointer;display:flex;align-items:center;justify-content:center}.pb:hover:not(:disabled){border-color:var(--accent-primary);background:var(--accent-primary);color:white}.pb:disabled{opacity:0.3;cursor:not-allowed}
    @keyframes shimmer{0%,100%{opacity:1}50%{opacity:0.4}}
  `]
})
export class InquiryComponent implements OnInit {
  private api = inject(ApiService);
  private auth = inject(AuthService);

  items = signal<InquiryItem[]>([]);
  loading = signal(true);
  error = signal('');
  q = '';
  shown = signal<InquiryItem[]>([]);
  pgNum = signal(1);
  readonly sz = 15;

  /** Known fields that are already rendered as named columns */
  private readonly knownKeys = new Set([
    'VBELN', 'VBELN_VA', 'INQUIRY', 'AUFNR', 'BELNR', 'INQ_NO', 'INQUIRY_NO',
    'AUDAT', 'ERDAT', 'ANGDT', 'DATE', 'BLDAT', 'BUDAT', 'CREATION_DATE', 'DOC_DATE',
    'NETWR', 'NETTO', 'KWMENG', 'AMOUNT', 'WRBTR', 'BRUTTO', 'NET_VALUE', 'VALUE',
    'WAERK', 'WAERS', 'CURRENCY', 'CURR',
    'GBSTK', 'STATUS', 'ABGST', 'FKSTK', 'BEARG', 'RFSTK', 'STAT', 'DOC_STATUS', 'VBTYP',
    'AUART', 'DOC_TYPE', 'TYPE', 'BSART',
    'MATNR', 'MATERIAL', 'MAT_NO', 'PRODUCT',
    'ARKTX', 'MAKTX', 'MATERIAL_DESC', 'MAT_DESC', 'DESCRIPTION', 'SHORT_TEXT',
    'MENGE', 'QTY', 'QUANTITY', 'ZMENG',
    'VRKME', 'MEINS', 'UNIT', 'SALES_UNIT', 'UOM',
    'BSTNK', 'BSTKD', 'PO_NUMBER', 'CUST_PO', 'IHREZ',
    'I_KUNNR', 'KUNNR', 'P_CUST_ID',
    'ERNAM', 'VKORG', 'VTWEG', 'SPART',
  ]);

  /** Extra columns discovered from the backend that aren't already mapped */
  extraCols = signal<string[]>([]);

  pageStart = computed(() => this.shown().length === 0 ? 0 : (this.pgNum()-1)*this.sz + 1);
  pageEnd = computed(() => Math.min(this.pgNum()*this.sz, this.shown().length));
  page = computed(() => {
    const s = (this.pgNum()-1)*this.sz;
    return this.shown().slice(s, s+this.sz);
  });
  pages = computed(() => Math.ceil(this.shown().length/this.sz)||1);

  ngOnInit() { this.loadData(); }

  loadData() {
    this.loading.set(true); this.error.set('');
    this.api.getInquiries(this.auth.getCurrentKunnr()).subscribe({
      next: d => {
        this.items.set(d);

        // Discover extra columns from first item's extras
        if (d.length > 0) {
          const extra = Object.keys(d[0].extras).filter(k => !this.knownKeys.has(k));
          this.extraCols.set(extra);
          console.log('[InquiryComponent] Extra columns discovered:', extra);
        }

        this.filter();
        this.loading.set(false);
      },
      error: (e:any) => { this.error.set(e?.message||'Error'); this.loading.set(false); }
    });
  }

  /** Check if any item has a non-empty value for a given field */
  hasCol(field: keyof InquiryItem): boolean {
    return this.items().some(i => {
      const v = i[field];
      return v && typeof v === 'string' && v.trim() !== '';
    });
  }

  filter() {
    const t = this.q.toLowerCase();
    this.shown.set(!t ? this.items() : this.items().filter(i =>
      (i.inquiryNumber||'').toLowerCase().includes(t) ||
      (i.date||'').toLowerCase().includes(t) ||
      (i.amount||'').toLowerCase().includes(t) ||
      (i.status||'').toLowerCase().includes(t) ||
      (i.docType||'').toLowerCase().includes(t) ||
      (i.material||'').toLowerCase().includes(t) ||
      (i.materialDesc||'').toLowerCase().includes(t) ||
      (i.customerPO||'').toLowerCase().includes(t) ||
      Object.values(i.extras).some(v => v.toLowerCase().includes(t))
    ));
    this.pgNum.set(1);
  }

  setPg(n: number) { this.pgNum.set(n); }

  fmtDate(d: string): string {
    if (!d) return '—';
    if (/^\d{8}$/.test(d)) return `${d.slice(0,4)}-${d.slice(4,6)}-${d.slice(6,8)}`;
    return d;
  }

  fmtAmt(v: string): string {
    const n = parseFloat(v);
    return isNaN(n) ? (v||'—') : new Intl.NumberFormat('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2}).format(n);
  }

  statusLabel(s: string): string {
    if (!s) return 'Open';
    const u = s.toUpperCase().trim();
    if (u === 'A' || u === 'C' || u.includes('COMP') || u.includes('CLOS')) return 'Completed';
    if (u === 'B' || u.includes('PART')) return 'Partial';
    if (u.includes('REJ') || u.includes('CANCEL')) return 'Rejected';
    return s || 'Open';
  }

  statusCls(s: string): string {
    const u = (s||'').toUpperCase();
    if (u==='A'||u==='C'||u.includes('COMP')||u.includes('CLOS')) return 'badge badge-c';
    if (u==='B'||u.includes('PART')) return 'badge badge-b';
    if (u.includes('REJ')||u.includes('CANCEL')) return 'badge badge-p';
    return 'badge badge-d';
  }

  /** Convert SAP field names like VBELN_VA to "Vbeln Va" */
  formatColName(col: string): string {
    return col.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()).replace(/\b\w+/g, w => w.charAt(0) + w.slice(1).toLowerCase());
  }

  friendly(m: string): string {
    if (!m) return 'Unknown error';
    if (m.includes('web service processing error')||m.toLowerCase().includes('web service')) return 'SAP backend error. Please retry or contact support.';
    if (m.toLowerCase().includes('invalid customer')) return 'Invalid Customer ID. Please check your account.';
    return m.length>120?m.slice(0,120)+'…':m;
  }
}

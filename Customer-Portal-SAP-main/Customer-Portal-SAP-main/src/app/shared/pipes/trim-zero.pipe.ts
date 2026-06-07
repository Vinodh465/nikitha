import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'trimZero',
  standalone: true
})
export class TrimZeroPipe implements PipeTransform {
  transform(value: any): string {
    if (value === null || value === undefined) return '';
    const str = String(value).trim();
    if (!str) return '';
    
    // Check if it is a decimal starting with zero(s) (e.g. "0.50", "00.50")
    if (/^0+\./.test(str)) {
      return str.replace(/^0+(?=\d)/, '');
    }
    
    return str.replace(/^0+(?!$)/, '');
  }
}

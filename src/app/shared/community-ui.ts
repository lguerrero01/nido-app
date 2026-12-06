import { Pipe, type PipeTransform } from '@angular/core';

@Pipe({ name: 'nidoRelativeDate' })
export class RelativeDatePipe implements PipeTransform {
  transform(value: string): string {
    const minutes = Math.max(0, Math.floor((Date.now() - Date.parse(value)) / 60000));
    if (minutes < 1) return 'Ahora mismo';
    if (minutes < 60) return `hace ${minutes} min`;
    if (minutes < 1440) return `hace ${Math.floor(minutes / 60)} h`;
    const days = Math.floor(minutes / 1440);
    return `hace ${days} ${days === 1 ? 'día' : 'días'}`;
  }
}

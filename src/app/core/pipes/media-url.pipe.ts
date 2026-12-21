import { Pipe, PipeTransform } from '@angular/core';
import { resolveMediaUrl } from '../utils/media.utils';

@Pipe({
  name: 'mediaUrl',
  standalone: true
})
export class MediaUrlPipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    return resolveMediaUrl(value);
  }
}


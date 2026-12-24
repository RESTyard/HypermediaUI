import { Component, input, effect, signal, inject } from '@angular/core';
import { DomSanitizer, SafeUrl } from '@angular/platform-browser';

@Component({
  selector: 'app-image-preview',
  templateUrl: './image-preview.component.html',
  styleUrl: './image-preview.component.css',
  standalone: false
})
export class ImagePreviewComponent {
  private sanitizer = inject(DomSanitizer);

  public readonly blob = input<Blob>();

  public static readonly supportedMimeTypes = new Set([
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/svg+xml',
    'image/webp',
    'image/bmp',
    'image/x-icon'
  ]);

  private readonly imageUrlState = signal<string | undefined>(undefined);
  public readonly imageUrl = this.imageUrlState.asReadonly();
  private readonly safeImageUrlState = signal<SafeUrl | undefined>(undefined);
  public readonly safeImageUrl = this.safeImageUrlState.asReadonly();

  constructor() {
    effect(onCleanup => {
      const blob = this.blob();
      this.imageUrlState.set(undefined);
      this.safeImageUrlState.set(undefined);
      if (!(blob instanceof Blob)) return;
      const url = URL.createObjectURL(blob);
      this.imageUrlState.set(url);
      this.safeImageUrlState.set(this.sanitizer.bypassSecurityTrustUrl(url));
      onCleanup(() => URL.revokeObjectURL(url));
    });
  }
}

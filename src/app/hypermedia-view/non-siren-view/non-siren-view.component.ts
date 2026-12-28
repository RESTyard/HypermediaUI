import { Component, input, computed, inject } from '@angular/core';
import { getBaseMimeType, getIconForMimeType } from '../mime-type-icon-mapping';
import { HypermediaClientService } from '../hypermedia-client.service';
import { TextPreviewComponent } from './text-preview/text-preview.component';
import { ImagePreviewComponent } from './image-preview/image-preview.component';
import { JsonPreviewComponent } from './json-preview/json-preview.component';
import { MatIcon } from '@angular/material/icon';
import { MatButton } from '@angular/material/button';
import { FileSizePipe } from '../../common/pipes/file-size.pipe';

export enum PreviewType {
  None,
  Image,
  Text,
  Json
}

@Component({
    selector: 'app-non-siren-view',
    templateUrl: './non-siren-view.component.html',
    styleUrl: './non-siren-view.component.css',
    imports: [MatIcon, MatButton, ImagePreviewComponent, TextPreviewComponent, JsonPreviewComponent, FileSizePipe]
})
export class NonSirenViewComponent {
  private hypermediaClient = inject(HypermediaClientService);

  public readonly contentType = input<string>();
  public readonly rawContent = input<unknown>();
  public readonly previewBlob = computed(() => {
    const content = this.rawContent();
    return content instanceof Blob ? content : undefined;
  });

  public readonly PreviewType = PreviewType;

  public readonly getPreviewType = computed((): PreviewType => {
    const type = this.contentType()?.toLowerCase();
    if (!type) return PreviewType.None;

    const base = getBaseMimeType(type) ?? type;

    if (ImagePreviewComponent.supportedMimeTypes.has(base) || type.startsWith('image/')) {
      return PreviewType.Image;
    }

    if (JsonPreviewComponent.supportedMimeTypes.has(base) ||
      (type.startsWith('application/vnd.') && type.endsWith('+json'))) {
      return PreviewType.Json;
    }

    if (TextPreviewComponent.supportedMimeTypes.has(base)) {
      return PreviewType.Text;
    }

    return PreviewType.None;
  });

  public readonly getIcon = computed(() => getIconForMimeType(this.contentType()));

  public readonly getDisplayMimeType = computed(() => getBaseMimeType(this.contentType()) ?? this.contentType());

  public readonly getContentSize = computed(() => this.previewBlob()?.size);

  download() {
    const url = this.hypermediaClient.currentApiPath.newestSegment;
    this.hypermediaClient.DownloadAsFile(url);
  }
}

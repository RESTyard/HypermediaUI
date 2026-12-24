import { Component, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ClipboardService } from 'ngx-clipboard';
import { EntitySearchService } from '../search/entity-search.service';
import { EmbeddedNavigationService } from '../page-navigation/embedded-navigation.service';
import { MatIconButton } from '@angular/material/button';
import { MatTooltip } from '@angular/material/tooltip';
import { MatIcon } from '@angular/material/icon';
import { NgxJsonViewerModule } from 'ngx-json-viewer';

// opens the root keys and their content, e.g. class and properties, but not deeper levels
const defaultDepth = 2;

@Component({
    selector: 'app-raw-view',
    templateUrl: './raw-view.component.html',
    styleUrls: ['./raw-view.component.scss'],
    imports: [MatIconButton, MatTooltip, MatIcon, NgxJsonViewerModule]
})
export class RawViewComponent {
  private clipboardService = inject(ClipboardService);
  protected search = inject(EntitySearchService);

  public readonly rawObject = input<unknown>();

  private readonly expandState = signal(true);
  public readonly expand = this.expandState.asReadonly();
  // -1 opens all levels; the full tree renders slowly for large entities
  private readonly depthState = signal(defaultDepth);
  public readonly depth = this.depthState.asReadonly();

  constructor() {
    inject(EmbeddedNavigationService).expandAllRequests
      .pipe(takeUntilDestroyed())
      .subscribe(expand => expand ? this.onExpand() : this.onCollapse());
  }

  copyToClipBoard() {
    this.clipboardService.copyFromContent(JSON.stringify(this.rawObject(), null, 2));
  }

  onExpand() {
    this.expandState.set(true);
    this.depthState.set(-1);
  }

  onDefaultDepth() {
    this.expandState.set(true);
    this.depthState.set(defaultDepth);
  }

  onCollapse() {
    this.expandState.set(false);
  }
}

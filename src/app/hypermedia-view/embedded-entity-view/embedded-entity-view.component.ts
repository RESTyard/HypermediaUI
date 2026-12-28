import { Component, forwardRef, input, computed, effect, inject, viewChildren } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatExpansionPanel, MatExpansionPanelHeader, MatExpansionPanelTitle, MatExpansionPanelDescription, MatExpansionPanelContent } from '@angular/material/expansion';
import { EmbeddedLinkEntity } from '../siren-parser/embedded-link-entity';
import { EmbeddedEntity } from '../siren-parser/embedded-entity';
import { getDisplayTextForRelation } from '../display-text-mapping';
import { getIconForRelation } from '../icon-mapping';
import { HypermediaClientService } from '../hypermedia-client.service';
import { ClipboardService } from 'ngx-clipboard';
import { Store } from '@ngrx/store';
import { AppSettings } from 'src/app/settings/app-settings';
import { AppConfig } from 'src/app.config.service';
import { selectEffectiveGeneralSettings } from 'src/app/store/selectors';
import { EntitySearchService } from '../search/entity-search.service';
import { EmbeddedNavigationService } from '../page-navigation/embedded-navigation.service';
import {
  embeddedEntityKey,
  embeddedHeaderTarget,
  embeddedLinkEntityTarget,
  rootEntityKey,
} from '../search/entity-search';
import { MatIconButton, MatButton } from '@angular/material/button';
import { MatTooltip } from '@angular/material/tooltip';
import { MatIcon } from '@angular/material/icon';
import { MatChipSet, MatChip, MatChipAvatar } from '@angular/material/chips';
import { SearchHighlightComponent } from '../search/search-highlight.component';
import { EntityViewComponent } from '../entity-view/entity-view.component';
import { MatCard } from '@angular/material/card';

@Component({
    selector: 'app-embedded-entity-view',
    templateUrl: './embedded-entity-view.component.html',
    styleUrls: ['./embedded-entity-view.component.scss'],
    imports: [MatIconButton, MatTooltip, MatIcon, MatExpansionPanel, MatExpansionPanelHeader, MatExpansionPanelTitle, MatChipSet, MatChip, MatChipAvatar, SearchHighlightComponent, MatExpansionPanelDescription, MatExpansionPanelContent, forwardRef(() => EntityViewComponent), MatCard, MatButton]
})
export class EmbeddedEntityViewComponent {
  private hypermediaClient = inject(HypermediaClientService);
  private clipboardService = inject(ClipboardService);

  public readonly embeddedLinkEntities = input<EmbeddedLinkEntity[]>([]);
  public readonly embeddedEntities = input<EmbeddedEntity[]>([]);
  public readonly entityKey = input(rootEntityKey);
  private readonly store = inject<Store<{ appSettings: AppSettings; appConfig: AppConfig }>>(Store);
  public readonly generalSettings = this.store.selectSignal(selectEffectiveGeneralSettings);

  protected search = inject(EntitySearchService);
  protected navigation = inject(EmbeddedNavigationService);
  protected readonly embeddedEntityKey = embeddedEntityKey;
  protected readonly embeddedHeaderTarget = embeddedHeaderTarget;
  protected readonly embeddedLinkEntityTarget = embeddedLinkEntityTarget;

  private readonly panels = viewChildren(MatExpansionPanel);

  constructor() {
      this.navigation.toggleRequests
        .pipe(takeUntilDestroyed())
        .subscribe(index => {
          if (this.isTopLevel()) this.panels()[index]?.toggle();
        });

      this.navigation.expandAllRequests
        .pipe(takeUntilDestroyed())
        .subscribe(expand => {
          if (!this.isTopLevel()) return;
          if (expand) this.expandAll();
          else this.collapseAll();
        });

      // Only ever opens panels: collapsing is left to the user, also when the search is cleared
      effect(() => {
        this.panels().forEach((panel, index) => {
          if (this.search.containsHit(embeddedEntityKey(this.entityKey(), index))) {
            panel.open();
          }
        });
      });
    }

  /** Only the embedded items of the displayed entity take part in the page navigation. */
  public readonly isTopLevel = computed(() => this.entityKey() === rootEntityKey);

  /** Clicking into or focusing a top level item makes it the one the page navigation continues from. */
  selectForNavigation(index: number) {
    if (this.isTopLevel()) this.navigation.select(index);
  }

  expandAll() {
    this.panels().forEach(panel => panel.open());
  }

  collapseAll() {
    this.panels().forEach(panel => panel.close());
  }

  navigateHref(href: string) {
    this.hypermediaClient.Navigate(href);
  }

  copyToClipBoard(href: string) {
    this.clipboardService.copyFromContent(href);
  }

  getRelationDisplayText(rel: string): string {
    return getDisplayTextForRelation(rel);
  }

  getRelationIcon(rel: string): string | undefined {
    return getIconForRelation(rel);
  }
}

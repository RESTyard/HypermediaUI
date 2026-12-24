import { Component, computed, forwardRef, inject, input } from '@angular/core';
import { SirenClientObject } from '../siren-parser/siren-client-object';
import { AppSettings } from 'src/app/settings/app-settings';
import { Store } from '@ngrx/store';
import { selectEffectiveGeneralSettings } from 'src/app/store/selectors';
import { AppConfig } from 'src/app.config.service';
import { entityClassesTarget, entityTitleTarget, rootEntityKey } from '../search/entity-search';
import { SearchHighlightComponent } from '../search/search-highlight.component';
import { PropertyTreeComponent } from '../property-tree/property-tree.component';
import { LinkViewComponent } from '../link-view/link-view.component';
import { ActionsViewComponent } from '../actions-view/actions-view.component';
import { EmbeddedEntityViewComponent } from '../embedded-entity-view/embedded-entity-view.component';

@Component({
    selector: 'app-entity-view',
    templateUrl: './entity-view.component.html',
    styleUrls: ['./entity-view.component.scss'],
    imports: [SearchHighlightComponent, PropertyTreeComponent, LinkViewComponent, ActionsViewComponent, forwardRef(() => EmbeddedEntityViewComponent)]
})
export class EntityViewComponent {
  private store = inject<Store<{
    appSettings: AppSettings;
    appConfig: AppConfig;
}>>(Store);


  public readonly entity = input(new SirenClientObject());
  public readonly showTitle = input(true);
  public readonly entityKey = input(rootEntityKey);

  public readonly title = computed(() => this.entity().title);
  public readonly embeddedLinkEntities = computed(() => this.entity().embeddedLinkEntities);
  public readonly embeddedEntities = computed(() => this.entity().embeddedEntities);
  public readonly classes = computed(() => this.entity().classes.join(','));
  public readonly links = computed(() => this.entity().links);
  public readonly properties = computed(() => this.entity().properties);
  public readonly actions = computed(() => this.entity().actions);
  public readonly generalSettings = this.store.selectSignal(selectEffectiveGeneralSettings);
  protected readonly entityTitleTarget = entityTitleTarget;
  protected readonly entityClassesTarget = entityClassesTarget;

}

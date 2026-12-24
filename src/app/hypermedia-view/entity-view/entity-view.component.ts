import { Component, computed, inject, input } from '@angular/core';
import { SirenClientObject } from '../siren-parser/siren-client-object';
import { AppSettings } from 'src/app/settings/app-settings';
import { Store } from '@ngrx/store';
import { selectEffectiveGeneralSettings } from 'src/app/store/selectors';
import { AppConfig } from 'src/app.config.service';
import { entityClassesTarget, entityTitleTarget, rootEntityKey } from '../search/entity-search';

@Component({
    selector: 'app-entity-view',
    templateUrl: './entity-view.component.html',
    styleUrls: ['./entity-view.component.scss'],
    standalone: false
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

import { Component, inject, input } from '@angular/core';
import {ActionType, HypermediaAction} from '../siren-parser/hypermedia-action';
import {actionTarget, rootEntityKey} from '../search/entity-search';
import {EntitySearchService} from '../search/entity-search.service';

@Component({
    selector: 'app-actions-view',
    templateUrl: './actions-view.component.html',
    styleUrls: ['./actions-view.component.scss'],
    standalone: false
})
export class ActionsViewComponent {
  protected search = inject(EntitySearchService);

  public readonly actions = input<HypermediaAction[]>([]);
  public readonly entityKey = input(rootEntityKey);
  protected readonly actionTarget = actionTarget;

  protected readonly ActionType = ActionType;
}

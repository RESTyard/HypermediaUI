import { Component, inject, input } from '@angular/core';
import {ActionType, HypermediaAction} from '../siren-parser/hypermedia-action';
import {actionTarget, rootEntityKey} from '../search/entity-search';
import {EntitySearchService} from '../search/entity-search.service';
import { ParameterlessActionViewComponent } from './parameterless-action-view/parameterless-action-view.component';
import { ParameterActionComponent } from './parameter-action/parameter-action.component';
import { FileUploadActionComponent } from './file-upload-action/file-upload-action.component';

@Component({
    selector: 'app-actions-view',
    templateUrl: './actions-view.component.html',
    styleUrls: ['./actions-view.component.scss'],
    imports: [ParameterlessActionViewComponent, ParameterActionComponent, FileUploadActionComponent]
})
export class ActionsViewComponent {
  protected search = inject(EntitySearchService);

  public readonly actions = input<HypermediaAction[]>([]);
  public readonly entityKey = input(rootEntityKey);
  protected readonly actionTarget = actionTarget;

  protected readonly ActionType = ActionType;
}

import { HypermediaClientService, ActionResults } from '../../hypermedia-client.service';
import { Component, DestroyRef, input, inject, signal } from '@angular/core';
import { HypermediaAction } from '../../siren-parser/hypermedia-action';
import { ProblemDetailsError } from 'src/app/error-dialog/problem-details-error';
import { getIconForHttpMethod } from '../../icon-mapping';
import { MatDialog } from '@angular/material/dialog';
import {doWithConfirmation} from "../../../common/confirmation-dialog/confirmation-dialog.component";
import {AppConfig} from 'src/app.config.service';
import {AppSettings} from "../../../settings/app-settings";
import {selectEffectiveGeneralSettings} from "../../../store/selectors";
import {Store} from "@ngrx/store";
import { MatCard } from '@angular/material/card';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { SearchHighlightComponent } from '../../search/search-highlight.component';
import { MatTooltip } from '@angular/material/tooltip';
import { MatMenuTrigger, MatMenu } from '@angular/material/menu';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { ProblemDetailsViewComponent } from '../../../error-dialog/problem-details-view/problem-details-view.component';

@Component({
    selector: 'app-parameterless-action-view',
    templateUrl: './parameterless-action-view.component.html',
    styleUrls: ['./parameterless-action-view.component.scss'],
    imports: [MatCard, MatButton, MatIcon, SearchHighlightComponent, MatTooltip, MatMenuTrigger, MatProgressSpinner, MatMenu, ProblemDetailsViewComponent]
})
export class ParameterlessActionViewComponent {
  private hypermediaClientService = inject(HypermediaClientService);
  private dialog = inject(MatDialog);
  private store = inject<Store<{
    appSettings: AppSettings;
    appConfig: AppConfig;
  }>>(Store);

  public readonly action = input.required<HypermediaAction>();
  public readonly searchTarget = input('');
  private readonly destroyRef = inject(DestroyRef);

  public readonly ActionResultsEnum = ActionResults;

  private readonly actionResultState = signal<ActionResults | null>(null);
  public readonly actionResult = this.actionResultState.asReadonly();
  private readonly actionResultLocationState = signal<string | null>(null);
  public readonly actionResultLocation = this.actionResultLocationState.asReadonly();
  private readonly actionMessageState = signal('');
  public readonly actionMessage = this.actionMessageState.asReadonly();
  private readonly executedState = signal(false);
  public readonly executed = this.executedState.asReadonly();
  private readonly problemDetailsErrorState = signal<ProblemDetailsError | null>(null);
  public readonly problemDetailsError = this.problemDetailsErrorState.asReadonly();
  public readonly generalSettings = this.store.selectSignal(selectEffectiveGeneralSettings);
  public readonly appConfig = this.store.selectSignal(x => x.appConfig);

  public executeAction() {
    doWithConfirmation(this.getActionConfigs(), this.dialog, this.doExecuteAction);
  }

  public getActionConfigs(): HypermediaUI.IActionClassConfiguration[] {
    return this.action().getConfigurations(this.appConfig().actionPopupWarningConfigurations);
  }

  private doExecuteAction = () => {
    const action = this.action();
    this.actionResultState.set(ActionResults.pending);
    this.executedState.set(true);
    this.hypermediaClientService.executeAction(
      action,
      (actionResults: ActionResults,
        resultLocation: string | null,
        content: unknown,
        problemDetailsError: ProblemDetailsError | null) => {

        if (this.destroyRef.destroyed || this.action() !== action) return;
        this.problemDetailsErrorState.set(problemDetailsError);
        this.actionResultState.set(actionResults);

        if (problemDetailsError) {
          this.actionMessageState.set(problemDetailsError.title);
        } else {
          this.actionMessageState.set('');
        }

        this.actionResultLocationState.set(resultLocation);
        if (resultLocation && this.generalSettings().autoFollowActionLocationOnSuccess) {
          setTimeout(() => {
            if (!this.destroyRef.destroyed && this.action() === action) this.navigateLocation(resultLocation);
          }, 1000);
        }
      });
  }

  navigateLocation(location: string) {
    this.hypermediaClientService.Navigate(location);
  }

  getBrowserUrl(url: string) {
    return this.hypermediaClientService.getBrowserUrl(url);
  }

  getIconForMethod(method: string): string | undefined {
    return getIconForHttpMethod(method);
  }

}

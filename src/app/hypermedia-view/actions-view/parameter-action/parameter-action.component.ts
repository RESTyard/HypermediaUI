import { ChangeDetectorRef, Component, DestroyRef, effect, input, inject, signal, untracked } from '@angular/core';
import { ProblemDetailsError } from 'src/app/error-dialog/problem-details-error';
import {
  ActionResults,
  HypermediaClientService,
} from '../../hypermedia-client.service';
import { HypermediaAction } from '../../siren-parser/hypermedia-action';
import { FormlyFieldConfig, FormlyFormBuilder, FormlyModule } from '@ngx-formly/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { FormlyJsonschema } from '@ngx-formly/core/json-schema';
import { getIconForHttpMethod } from '../../icon-mapping';
import { MatDialog } from '@angular/material/dialog';
import {doWithConfirmation} from "../../../common/confirmation-dialog/confirmation-dialog.component";
import {AppConfig} from 'src/app.config.service';
import {Store} from "@ngrx/store";
import {AppSettings} from "../../../settings/app-settings";
import {selectEffectiveGeneralSettings} from "../../../store/selectors";
import {actionParameterValue, createActionFormlyFields, describeInvalidControls} from '../../formly-extensions';
import { MatExpansionPanel, MatExpansionPanelHeader, MatExpansionPanelTitle, MatExpansionPanelContent } from '@angular/material/expansion';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { SearchHighlightComponent } from '../../search/search-highlight.component';
import { MatTooltip } from '@angular/material/tooltip';
import { MatMenuTrigger, MatMenu } from '@angular/material/menu';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { ProblemDetailsViewComponent } from '../../../error-dialog/problem-details-view/problem-details-view.component';

@Component({
    selector: 'app-parameter-action',
    templateUrl: './parameter-action.component.html',
    styleUrls: ['./parameter-action.component.scss'],
    providers: [FormlyFormBuilder],
    imports: [MatExpansionPanel, MatExpansionPanelHeader, MatExpansionPanelTitle, MatButton, MatIcon, SearchHighlightComponent, MatTooltip, MatExpansionPanelContent, ReactiveFormsModule, FormlyModule, MatMenuTrigger, MatProgressSpinner, MatMenu, ProblemDetailsViewComponent]
})
export class ParameterActionComponent {
  private hypermediaClientService = inject(HypermediaClientService);
  private formlyJsonschema = inject(FormlyJsonschema);
  private readonly formlyFormBuilder = inject(FormlyFormBuilder);
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private dialog = inject(MatDialog);
  private store = inject<Store<{
    appSettings: AppSettings;
    appConfig: AppConfig;
  }>>(Store);

  public readonly action = input.required<HypermediaAction>();
  public readonly searchTarget = input('');

  public readonly ActionResultsEnum = ActionResults;

  private readonly actionResultState = signal(ActionResults.undefined);
  public readonly actionResult = this.actionResultState.asReadonly();
  private readonly actionResultLocationState = signal<string | null>(null);
  public readonly actionResultLocation = this.actionResultLocationState.asReadonly();
  private readonly actionMessageState = signal('');
  public readonly actionMessage = this.actionMessageState.asReadonly();
  private readonly executedState = signal(false);
  public readonly executed = this.executedState.asReadonly();
  private readonly problemDetailsErrorState = signal<ProblemDetailsError | null>(null);
  public readonly problemDetailsError = this.problemDetailsErrorState.asReadonly();
  private readonly formlyFieldsState = signal<FormlyFieldConfig[]>([]);
  public readonly formlyFields = this.formlyFieldsState.asReadonly();
  form: FormGroup = new FormGroup({});
  private readonly modelState = signal<object | undefined>(undefined);
  public readonly model = this.modelState.asReadonly();
  public readonly generalSettings = this.store.selectSignal(selectEffectiveGeneralSettings);
  public readonly appConfig = this.store.selectSignal(x => x.appConfig);

  constructor() {
    effect(onCleanup => {
      const action = this.action();
      untracked(() => {
        this.form = new FormGroup({});
        this.formlyFieldsState.set([]);
        this.modelState.set(undefined);
        // Reactive Forms expose mutable control state; notify the view when validity changes.
        const statusSubscription = this.form.statusChanges.subscribe(() => this.changeDetector.markForCheck());
        const schemaSubscription = action.waheActionParameterJsonSchema?.subscribe(jsonSchema => {
          const fields = createActionFormlyFields(this.formlyJsonschema, jsonSchema);
          const model = action.defaultValues ?? {};
          this.formlyFormBuilder.build({ form: this.form, fieldGroup: fields, model, options: {} });
          this.modelState.set(model);
          this.formlyFieldsState.set(fields);
        });
        onCleanup(() => {
          statusSubscription.unsubscribe();
          schemaSubscription?.unsubscribe();
        });
      });
    });
  }

  canSubmit = () => this.form.valid;

  submitBlockedReason = () => `Please fix: ${describeInvalidControls(this.form).join(', ')}`;

  public onActionSubmitted() {
    if (!this.canSubmit()) {
      console.log('not valid');
      return;
    }

    doWithConfirmation(this.getActionConfigs(), this.dialog, this.doActionSubmitted);
  }

  public getActionConfigs(): HypermediaUI.IActionClassConfiguration[] {
    return this.action().getConfigurations(this.appConfig().actionPopupWarningConfigurations);
  }

  private doActionSubmitted = () => {
    const action = this.action();
    action.parameters = actionParameterValue(this.form, this.formlyFields());
    this.actionResultState.set(ActionResults.pending);
    this.executedState.set(true);

    this.hypermediaClientService.executeAction(
      action,
      (
        result: ActionResults,
        resultLocation: string | null,
        content: string,
        problemDetailsError: ProblemDetailsError | null,
      ) => {
        if (this.destroyRef.destroyed || this.action() !== action) return;
        this.problemDetailsErrorState.set(problemDetailsError);
        this.actionResultState.set(result);

        if (problemDetailsError) {
          this.actionMessageState.set(problemDetailsError.title);
        } else {
          this.actionMessageState.set('');
        }

        // todo handle if it has content AND location
        this.actionResultLocationState.set(resultLocation);
        if (resultLocation && this.generalSettings().autoFollowActionLocationOnSuccess) {
          setTimeout(() => {
            if (!this.destroyRef.destroyed && this.action() === action) this.navigateLocation(resultLocation);
          }, 1000);
        }
      },
    );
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

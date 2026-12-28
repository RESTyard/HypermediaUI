import { ChangeDetectorRef, Component, DestroyRef, effect, input, inject, signal, untracked } from '@angular/core';
import {HypermediaAction} from '../../siren-parser/hypermedia-action';
import { FileInputValue, DropzoneComponent, FileInputDirective } from '@ngx-dropzone/cdk';
import {ActionResults, HypermediaClientService} from '../../hypermedia-client.service';
import {ProblemDetailsError} from '../../../error-dialog/problem-details-error';
import {MatSnackBar} from '@angular/material/snack-bar';
import { getIconForHttpMethod } from '../../icon-mapping';
import { MatDialog } from '@angular/material/dialog';
import { ConfirmationDialogComponent } from '../../../common/confirmation-dialog/confirmation-dialog.component';
import {AppConfig} from 'src/app.config.service';
import { FileSizePipe } from 'src/app/common/pipes/file-size.pipe';
import {Store} from "@ngrx/store";
import {AppSettings} from "../../../settings/app-settings";
import {selectEffectiveGeneralSettings} from "../../../store/selectors";
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { FormlyFieldConfig, FormlyFormBuilder, FormlyModule } from '@ngx-formly/core';
import { FormlyJsonschema } from '@ngx-formly/core/json-schema';
import { getIconForMimeType } from '../../mime-type-icon-mapping';
import {actionParameterValue, createActionFormlyFields, describeInvalidControls} from '../../formly-extensions';
import { MatExpansionPanel, MatExpansionPanelHeader, MatExpansionPanelTitle, MatExpansionPanelContent } from '@angular/material/expansion';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { SearchHighlightComponent } from '../../search/search-highlight.component';
import { MatTooltip } from '@angular/material/tooltip';
import { MatMenuTrigger, MatMenu } from '@angular/material/menu';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { ProblemDetailsViewComponent } from '../../../error-dialog/problem-details-view/problem-details-view.component';

@Component({
    selector: 'app-file-upload-action',
    templateUrl: './file-upload-action.component.html',
    styleUrls: ['./file-upload-action.component.scss'],
    // Field types such as arrays need this component's view context during preparation.
    providers: [FormlyFormBuilder],
    imports: [MatExpansionPanel, MatExpansionPanelHeader, MatExpansionPanelTitle, MatButton, MatIcon, SearchHighlightComponent, MatTooltip, MatExpansionPanelContent, ReactiveFormsModule, FormlyModule, DropzoneComponent, FileInputDirective, MatIconButton, MatMenuTrigger, MatProgressSpinner, MatMenu, ProblemDetailsViewComponent, FileSizePipe]
})
export class FileUploadActionComponent {
  private hypermediaClientService = inject(HypermediaClientService);
  private formlyJsonschema = inject(FormlyJsonschema);
  private formlyFormBuilder = inject(FormlyFormBuilder);
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private snackBar = inject(MatSnackBar);
  private dialog = inject(MatDialog);
  private store = inject<Store<{
    appSettings: AppSettings;
    appConfig: AppConfig;
  }>>(Store);


  public readonly action = input.required<HypermediaAction>();
  public readonly searchTarget = input('');
  private readonly filesState = signal<File[]>([]);
  public readonly files = this.filesState.asReadonly();
  private readonly formlyFieldsState = signal<FormlyFieldConfig[]>([]);
  public readonly formlyFields = this.formlyFieldsState.asReadonly();
  form = new FormGroup({});
  private readonly modelState = signal<object | undefined>(undefined);
  public readonly model = this.modelState.asReadonly();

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

  private fileSizePipe = new FileSizePipe();
  public readonly generalSettings = this.store.selectSignal(selectEffectiveGeneralSettings);
  public readonly appConfig = this.store.selectSignal(x => x.appConfig);

  constructor() {
    effect(onCleanup => {
      const action = this.action();
      untracked(() => {
        this.form = new FormGroup({});
        this.formlyFieldsState.set([]);
        this.modelState.set(undefined);
        const statusSubscription = this.form.statusChanges.subscribe(() => this.changeDetector.markForCheck());
        const schemaSubscription = action.waheActionParameterJsonSchema?.subscribe(jsonSchema => {
          const fields = createActionFormlyFields(this.formlyJsonschema, jsonSchema);
          const model = action.defaultValues ?? {};
          // Initialize validity before the lazy panel renders bindings that depend on it.
          this.formlyFormBuilder.build({form: this.form, fieldGroup: fields, model, options: {}});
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

  private formatDate(date: Date) {
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const padLeft = (num: number) => `${num < 10 ? '0' + num : num}`;
    return `${year}-${padLeft(month)}-${padLeft(day)}`;
  }

  onSelect(value: FileInputValue) {
    const selectedFiles = value == null ? [] : Array.isArray(value) ? value : [value];
    const acceptedFiles: File[] = [];
    const rejectedFilesMessage: string[] = [];

    selectedFiles.forEach((file) => {
      if (!this.acceptsFile(file)) {
        rejectedFilesMessage.push(`${file.name} has wrong type. Acceptable: ${this.action().FileUploadConfiguration.getAcceptString()}`);
      } else if (this.action().FileUploadConfiguration.MaxFileSizeBytes > -1 && file.size > this.action().FileUploadConfiguration.MaxFileSizeBytes) {
        rejectedFilesMessage.push(`${file.name} too big (${this.fileSizePipe.transform(file.size)} > ${this.fileSizePipe.transform(this.action().FileUploadConfiguration.MaxFileSizeBytes)})`);
      } else if (!this.action().FileUploadConfiguration.AllowMultiple && (this.files().length > 0 || acceptedFiles.length > 0)) {
        rejectedFilesMessage.push('Only one file is allowed');
      } else {
        acceptedFiles.push(file);
      }
    });

    this.filesState.update(files => [...files, ...acceptedFiles]);
    if (rejectedFilesMessage.length > 0) {
      this.snackBar.open(rejectedFilesMessage.join('\n'), undefined, {
        panelClass: ['error-snackbar']
      });
    }
  }

  private acceptsFile(file: File): boolean {
    const accept = this.action().FileUploadConfiguration.Accept;
    if (accept.length === 0 || accept.includes('*')) {
      return true;
    }

    const lowerCaseName = file.name.toLowerCase();
    return accept.some((entry) => {
      const acceptedType = entry.trim().toLowerCase();
      if (acceptedType.startsWith('.')) {
        return lowerCaseName.endsWith(acceptedType);
      }
      if (acceptedType.endsWith('/*')) {
        return file.type.toLowerCase().startsWith(acceptedType.slice(0, -1));
      }
      return file.type.toLowerCase() === acceptedType;
    });
  }

  hasFiles(): boolean {
    return this.files().length > 0
  }

  onRemove($event:File) {
    this.filesState.update(files => files.filter(file => file !== $event));
  }

  canSubmit = () => this.hasFiles() && this.form.valid;

  submitBlockedReason = () => [
    ...(this.hasFiles() ? [] : ['Please select a file.']),
    ...(this.form.valid ? [] : [`Please fix: ${describeInvalidControls(this.form).join(', ')}`]),
  ].join(' ');

  onSubmit() {
    if (!this.canSubmit()) {
      return;
    }

    const configs = this.action().getConfigurations(this.appConfig().actionPopupWarningConfigurations);
    this.submitWithConfirmation(configs);
  }

  private submitWithConfirmation(configs: HypermediaUI.IActionClassConfiguration[]) {
    if (configs.length > 0) {
      const config = configs[0];
      const dialogRef = this.dialog.open(ConfirmationDialogComponent, {
        data: {
          title: config.title,
          message: config.message
        }
      });

      dialogRef.afterClosed().subscribe(result => {
        if (result) {
          this.submitWithConfirmation(configs.slice(1));
        }
      });
    } else {
      this.doSubmit();
    }
  }

  public getActionConfigs(): HypermediaUI.IActionClassConfiguration[] {
    return this.action().getConfigurations(this.appConfig().actionPopupWarningConfigurations);
  }

  private doSubmit() {
    const action = this.action();
    action.files = this.files();
    if (action.waheActionParameterName) {
      action.parameters = actionParameterValue(this.form, this.formlyFields());
    }
    this.actionResultState.set(ActionResults.pending);
    this.executedState.set(true);

    this.hypermediaClientService.executeAction(
      action,
      (result: ActionResults,
        resultLocation: string | null,
        content: string,
        problemDetailsError: ProblemDetailsError | null) => {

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

  getIconForFile(file: File): string {
    return getIconForMimeType(file.type);
  }
}

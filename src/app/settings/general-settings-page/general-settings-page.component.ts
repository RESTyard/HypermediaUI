import { ChangeDetectorRef, Component, DestroyRef, effect, inject, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, Validators, ReactiveFormsModule } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AppSettings } from '../app-settings';
import { Store } from '@ngrx/store';
import { updateGeneralAppSettings } from 'src/app/store/appsettings.actions';
import { SettingsService } from '../services/settings.service';
import { AppConfig } from 'src/app.config.service';
import { MatSlideToggle } from '@angular/material/slide-toggle';
import { MatFormField, MatLabel, MatInput } from '@angular/material/input';

@Component({
    selector: 'app-general-settings-page',
    templateUrl: './general-settings-page.component.html',
    styleUrls: ['./general-settings-page.component.scss'],
    imports: [MatSlideToggle, ReactiveFormsModule, MatFormField, MatLabel, MatInput]
})
export class GeneralSettingsPageComponent {
  private readonly settingsService = inject(SettingsService);
  private readonly store = inject<Store<{ appSettings: AppSettings; appConfig: AppConfig }>>(Store);
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);
  private readonly changeDetector = inject(ChangeDetectorRef);

  public readonly generalSettings = this.store.selectSignal(state => state.appSettings.generalSettings);
  public readonly disableDeveloperControls = this.store.selectSignal(state => state.appConfig.disableDeveloperControls);
  public readonly showRawTab = new FormControl(false, { nonNullable: true });
  public readonly showClasses = new FormControl(false, { nonNullable: true });
  public readonly showEmptyEntities = new FormControl(false, { nonNullable: true });
  public readonly showEmptyProperties = new FormControl(false, { nonNullable: true });
  public readonly showNullProperties = new FormControl(false, { nonNullable: true });
  public readonly showEmptyLinks = new FormControl(false, { nonNullable: true });
  public readonly showEmptyActions = new FormControl(false, { nonNullable: true });
  public readonly autoFollowActionLocationOnSuccess = new FormControl(false, { nonNullable: true });
  public readonly useEmbeddingPropertyForActionParameters = new FormControl(false, { nonNullable: true });
  public readonly showHostInformation = new FormControl(false, { nonNullable: true });
  public readonly showPropertyTreeControls = new FormControl(false, { nonNullable: true });
  public readonly showSearch = new FormControl(false, { nonNullable: true });
  public readonly actionExecutionTimeoutMs = new FormControl(0, { validators: Validators.required, nonNullable: true });

  private readonly booleanSettingKeys = [
    'showRawTab', 'showClasses', 'showEmptyEntities', 'showEmptyProperties', 'showNullProperties',
    'showEmptyLinks', 'showEmptyActions', 'autoFollowActionLocationOnSuccess',
    'useEmbeddingPropertyForActionParameters', 'showHostInformation', 'showPropertyTreeControls', 'showSearch'
  ] as const;

  constructor() {
    for (const key of this.booleanSettingKeys) {
      this[key].setValue(this.generalSettings()[key], { emitEvent: false });
      this[key].valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(value => {
        this.store.dispatch(updateGeneralAppSettings({ newGeneralSettings: this.generalSettings().set(key, value) }));
      });
    }
    this.actionExecutionTimeoutMs.setValue(this.generalSettings().actionExecutionTimeoutMs, { emitEvent: false });
    this.actionExecutionTimeoutMs.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(value => {
      this.store.dispatch(updateGeneralAppSettings({
        newGeneralSettings: this.generalSettings().set('actionExecutionTimeoutMs', value ?? 60000)
      }));
    });
    effect(() => {
      const settings = this.generalSettings();
      untracked(() => {
        for (const key of this.booleanSettingKeys) this[key].setValue(settings[key], { emitEvent: false });
        this.actionExecutionTimeoutMs.setValue(settings.actionExecutionTimeoutMs, { emitEvent: false });
        // Reactive Forms retain their mutable control API; synchronize the host's bindings too.
        this.changeDetector.markForCheck();
      });
    });
  }

  saveSites(): void {
    this.settingsService.SaveCurrentSettings();
    this.snackBar.open('Settings saved.');
  }
}

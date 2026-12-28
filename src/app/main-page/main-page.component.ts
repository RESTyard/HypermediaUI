import { HypermediaClientService } from '../hypermedia-view/hypermedia-client.service';
import { Component, input, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { AppConfig } from 'src/app.config.service';
import { Store } from '@ngrx/store';
import { CurrentEntryPoint } from '../store/entrypoint.reducer';
import { redirectToHuiPage } from '../utils/redirect';
import { ApiPath } from '../hypermedia-view/api-path';
import { MatToolbar } from '@angular/material/toolbar';
import { MatIcon } from '@angular/material/icon';
import { SettingsMenuComponent } from '../settings/settings-menu/settings-menu.component';
import { MatFormField, MatInput, MatHint, MatError, MatSuffix } from '@angular/material/input';
import { MatIconButton, MatButton } from '@angular/material/button';

@Component({
    selector: 'app-main-page',
    templateUrl: './main-page.component.html',
    styleUrls: ['./main-page.component.scss'],
    imports: [MatToolbar, MatIcon, SettingsMenuComponent, ReactiveFormsModule, FormsModule, MatFormField, MatInput, MatHint, MatError, MatIconButton, MatSuffix, MatButton]
})
export class MainPageComponent {
  private hypermediaClientService = inject(HypermediaClientService);
  private store = inject<Store<{
    appConfig: AppConfig;
    currentEntryPoint: CurrentEntryPoint;
}>>(Store);

  public readonly showSettingsIcon = this.store.selectSignal(state => !state.appConfig.disableDeveloperControls);

  // note: \ need to be escaped by using \\
  private readonly URL_REGEX = "https?:\\/\\/(www\\.)?[-a-zA-Z0-9@:%._\\+~#=]{1,256}\\.[a-zA-Z0-9()]{1,6}\\b([-a-zA-Z0-9()!@:%_\\+.~#?&\\/\\/=]*)";

  public urlFormControl: FormControl;

  public readonly apiEntryPoint = input('');

  constructor() {
    const store = this.store;

    store
      .select(state => state.appConfig)
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: appConfig => {
          if (appConfig.onlyAllowConfiguredEntryPoints && appConfig.configuredEntryPoints !== undefined) {
            if (appConfig.configuredEntryPoints.length > 0) {
              const config = appConfig.configuredEntryPoints[0];
              redirectToHuiPage(
                config.title,
                config.alias,
                new ApiPath([config.entryPointUri]),
                this.store,
                this.hypermediaClientService,
                { inplace: true }
              );
            }
          }
        }
      });
    this.urlFormControl = new FormControl("", [
        Validators.required,
        Validators.pattern(this.URL_REGEX)
      ]);
  }

  navigate() {
    redirectToHuiPage(
      'Hypermedia UI',
      'hui',
      new ApiPath([this.urlFormControl.value]),
      this.store,
      this.hypermediaClientService,
      { inplace: false}
    )
  }
}

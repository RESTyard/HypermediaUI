import { ApplicationConfig, importProvidersFrom, inject, provideAppInitializer,
  provideBrowserGlobalErrorListeners, provideZonelessChangeDetection } from '@angular/core';
import { HTTP_INTERCEPTORS } from '@angular/common/http';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { MAT_TOOLTIP_DEFAULT_OPTIONS, MatTooltipDefaultOptions } from '@angular/material/tooltip';
import { AppConfigService } from 'src/app.config.service';
import { ErrorDialogModule } from './error-dialog/error-dialog.module';
import { ProblemDetailsErrorService } from './error-dialog/problem-details-error.service';
import { GlobalNavigationEvents } from './global-navigation.events';
import { HypermediaViewModule } from './hypermedia-view/hypermedia-view.module';
import { CustomHeadersInterceptor } from './settings/custom-headers.interceptor';
import { SettingsModule } from './settings/settings.module';
import { importStore } from './store/store-module';
import { appRoutes } from './app.routes';

export const myCustomTooltipDefaults: MatTooltipDefaultOptions = {
  showDelay: 600,
  hideDelay: 0,
  touchendHideDelay: 0,
};

export const appConfig: ApplicationConfig = {
  providers: [
    provideZonelessChangeDetection(),
    provideBrowserGlobalErrorListeners(),
    importProvidersFrom(BrowserAnimationsModule, SettingsModule, ErrorDialogModule, HypermediaViewModule, importStore()),
    provideAppInitializer(() => inject(AppConfigService).load()),
    { provide: HTTP_INTERCEPTORS, useClass: CustomHeadersInterceptor, multi: true },
    { provide: MAT_TOOLTIP_DEFAULT_OPTIONS, useValue: myCustomTooltipDefaults },
    ProblemDetailsErrorService,
    GlobalNavigationEvents,
    provideRouter(appRoutes),
  ],
};

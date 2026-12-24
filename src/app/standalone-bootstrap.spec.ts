import { ApplicationInitStatus } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HTTP_INTERCEPTORS } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Store } from '@ngrx/store';
import { AppConfig } from 'src/app.config.service';
import { appConfig } from './app.config';
import { ErrorDialogPresenter } from './error-dialog/error-dialog-presenter.service';
import { AuthService } from './hypermedia-view/auth.service';
import { HypermediaClientService } from './hypermedia-view/hypermedia-client.service';
import { HypermediaControlComponent } from './hypermedia-view/hypermedia-control/hypermedia-control.component';
import { MainPageComponent } from './main-page/main-page.component';
import { CustomHeadersInterceptor } from './settings/custom-headers.interceptor';
import { SettingsService } from './settings/services/settings.service';

describe('Standalone bootstrap configuration', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [MainPageComponent, HypermediaControlComponent],
      providers: [...appConfig.providers, provideHttpClientTesting()],
    });
    TestBed.inject(HttpTestingController).expectOne('app.config.json').flush({ disableDeveloperControls: false });
  });

  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('loads application configuration into the root store through the real initializer', async () => {
    await TestBed.inject(ApplicationInitStatus).donePromise;
    const store = TestBed.inject<Store<{ appConfig: AppConfig }>>(Store);
    expect(store.selectSignal(state => state.appConfig.disableDeveloperControls)()).toBeFalse();
  });

  for (const component of [MainPageComponent, HypermediaControlComponent]) {
    it(`${component.name} shares application services with the root injector`, () => {
      const fixture = TestBed.createComponent<unknown>(component);
      const injector = fixture.debugElement.injector;
      expect(injector.get(Store)).toBe(TestBed.inject(Store));
      expect(injector.get(SettingsService)).toBe(TestBed.inject(SettingsService));
      expect(injector.get(HypermediaClientService)).toBe(TestBed.inject(HypermediaClientService));
      expect(injector.get(AuthService)).toBe(TestBed.inject(AuthService));
      expect(injector.get(ErrorDialogPresenter)).toBe(TestBed.inject(ErrorDialogPresenter));
    });
  }

  it('registers the custom header interceptor exactly once', () => {
    const interceptors = TestBed.inject(HTTP_INTERCEPTORS);
    expect(interceptors.filter(interceptor => interceptor instanceof CustomHeadersInterceptor).length).toBe(1);
  });
});

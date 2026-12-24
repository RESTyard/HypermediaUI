import { ApplicationRef, Component, Directive, DoCheck, input, provideZoneChangeDetection, provideZonelessChangeDetection, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Router, RouterModule, provideRouter } from '@angular/router';
import { Store } from '@ngrx/store';
import { firstValueFrom } from 'rxjs';
import { AppComponent } from './app.component';
import { ErrorDialogContainerProvider } from './error-dialog/application-root.provider';
import { SettingsService } from './settings/services/settings.service';
import { AppSettingsStorageModel } from './settings/services/AppSettings';
import { importStore } from './store/store-module';
import { AppSettings } from './settings/app-settings';

@Component({ template: '<p>First page: {{ count() }}</p>' })
class FirstTestPage {
  readonly count = signal(0);
}

@Component({ template: '<p>Second page</p>' })
class SecondTestPage {}

@Component({ selector: 'app-test-error', template: '<p>{{ message() }}</p>' })
class DynamicTestError {
  readonly message = input('Initial error');
}

// Observe checks of the actual root template without adding production hooks or changing it.
@Directive({ selector: 'router-outlet' })
class RootViewCheckProbe implements DoCheck {
  checks = 0;
  ngDoCheck() { this.checks++; }
}

describe('AppComponent', () => {
  let fixture: ComponentFixture<AppComponent>;
  let previousSettings: string | null;

  beforeEach(async () => {
    previousSettings = localStorage.getItem(SettingsService.AppSettingsKey);
    const settings = new AppSettingsStorageModel();
    settings.GeneralSettings.showClasses = true;
    settings.GeneralSettings.actionExecutionTimeoutMs = 12345;
    localStorage.setItem(SettingsService.AppSettingsKey, JSON.stringify(settings));

    await TestBed.configureTestingModule({
      declarations: [AppComponent],
      imports: [RouterModule, RootViewCheckProbe, FirstTestPage, SecondTestPage, DynamicTestError, importStore()],
      providers: [
        ErrorDialogContainerProvider,
        SettingsService,
        provideRouter([
          { path: '', component: FirstTestPage },
          { path: 'second', component: SecondTestPage }
        ]),
        provideZonelessChangeDetection()
      ]
    }).compileComponents();
    fixture = TestBed.createComponent(AppComponent);
    fixture.autoDetectChanges();
    await TestBed.inject(Router).navigateByUrl('/');
    await fixture.whenStable();
  });

  afterEach(() => {
    if (previousSettings === null) {
      localStorage.removeItem(SettingsService.AppSettingsKey);
    } else {
      localStorage.setItem(SettingsService.AppSettingsKey, previousSettings);
    }
  });

  it('renders the initial route through the real router outlet', () => {
    expect(fixture.nativeElement.querySelector('router-outlet')).not.toBeNull();
    expect(fixture.nativeElement.textContent).toContain('First page: 0');
  });

  it('renders route changes under zoneless detection', async () => {
    await TestBed.inject(Router).navigateByUrl('/second');
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Second page');
    expect(fixture.nativeElement.textContent).not.toContain('First page');
  });

  it('renders child signal updates beneath the application shell', async () => {
    const page = fixture.debugElement.query(By.directive(FirstTestPage)).componentInstance as FirstTestPage;
    page.count.set(42);
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('First page: 42');
  });

  it('loads persisted settings when the root component is constructed', () => {
    const store = TestBed.inject<Store<{ appSettings: AppSettings }>>(Store);
    const settings = store.selectSignal(state => state.appSettings.generalSettings)();
    expect(settings.showClasses).toBeTrue();
    expect(settings.actionExecutionTimeoutMs).toBe(12345);
  });

  it('registers the root view container for error dialogs', async () => {
    const container = await firstValueFrom(TestBed.inject(ErrorDialogContainerProvider).container());
    expect(container.element.nativeElement).toBe(fixture.nativeElement);
  });

  it('supports dynamic view insertion through the registered error container', async () => {
    const container = await firstValueFrom(TestBed.inject(ErrorDialogContainerProvider).container());
    const error = container.createComponent(DynamicTestError);
    try {
      await fixture.whenStable();
      expect(error.location.nativeElement.textContent).toBe('Initial error');
      expect(error.location.nativeElement.isConnected).toBeTrue();
      error.setInput('message', 'Updated error');
      await fixture.whenStable();
      expect(error.location.nativeElement.textContent).toBe('Updated error');
    } finally {
      error.destroy();
    }
  });

});

describe('AppComponent change detection', () => {
  it('skips unchanged root views during a zone-based global application tick', async () => {
    // A zoneless tick only visits notified views, even for Eager. Use a global tick to verify OnPush.
    await TestBed.configureTestingModule({
      declarations: [AppComponent],
      imports: [RouterModule, RootViewCheckProbe, importStore()],
      providers: [ErrorDialogContainerProvider, SettingsService, provideRouter([]), provideZoneChangeDetection()]
    }).compileComponents();
    const fixture = TestBed.createComponent(AppComponent);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    const probe = fixture.debugElement.query(By.directive(RootViewCheckProbe)).injector.get(RootViewCheckProbe);
    expect(probe.checks).toBeGreaterThan(0);
    probe.checks = 0;
    const appRef = TestBed.inject(ApplicationRef);
    appRef.attachView(fixture.componentRef.hostView);
    appRef.tick();
    expect(probe.checks).toBe(0);
  });
});

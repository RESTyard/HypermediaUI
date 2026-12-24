import { waitForAsync, ComponentFixture, TestBed } from '@angular/core/testing';

import { HypermediaControlComponent } from './hypermedia-control.component';
import { HypermediaClientServiceMock, provideHypermediaClientServiceMock } from 'src/app/test/HypermediaClientServiceMock';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { isSignal, Signal, signal, ValueProvider, WritableSignal } from '@angular/core';
import { ReplaySubject } from 'rxjs';
import { importStore } from 'src/app/store/store-module';
import { AuthService } from '../auth.service';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import {GlobalNavigationEvents} from "../../global-navigation.events";
import { SettingsService } from 'src/app/settings/services/settings.service';
import { HypermediaClientService } from '../hypermedia-client.service';
import { SirenClientObject } from '../siren-parser/siren-client-object';
import { EntitySearchService } from '../search/entity-search.service';
import { EmbeddedNavigationService } from '../page-navigation/embedded-navigation.service';
import { MediaTypes } from '../MediaTypes';
import { Store } from '@ngrx/store';
import { AppConfig } from 'src/app.config.service';
import { AppSettings, GeneralSettings } from 'src/app/settings/app-settings';
import { CurrentEntryPoint } from 'src/app/store/entrypoint.reducer';
import { updateAppConfig } from 'src/app/store/appconfig.actions';
import { updateEntryPoint } from 'src/app/store/entrypoint.actions';
import { updateGeneralAppSettings } from 'src/app/store/appsettings.actions';

describe('HypermediaControlComponent', () => {
  let component: HypermediaControlComponent;
  let fixture: ComponentFixture<HypermediaControlComponent>;
  let authUserName: WritableSignal<string | undefined>;
  let queryParams: ReplaySubject<Params>;

  beforeEach(waitForAsync(() => {
    authUserName = signal<string | undefined>(undefined);
    queryParams = new ReplaySubject<Params>(1);
    TestBed.configureTestingModule({
      declarations: [
        HypermediaControlComponent
      ],
      imports: [
        importStore(),
        MatToolbarModule,
        MatIconModule,
        MatButtonModule,
        MatButtonToggleModule,
        MatSlideToggleModule,
        MatTooltipModule,
        MatMenuModule,
        MatDividerModule,
      ],
      providers: [
        provideHypermediaClientServiceMock(),
        SettingsService,
        {
          provide: ActivatedRoute,
          useValue: {
            queryParams,
          },
        } as ValueProvider,
        GlobalNavigationEvents,
        { provide: AuthService, useValue: { userName: authUserName, redirectToLogoutIfSessionSupported: async () => false } },
      ],
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(HypermediaControlComponent);
    component = fixture.componentInstance;
    fixture.autoDetectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('handles current query parameters during construction before the first render', () => {
    fixture.destroy();
    const navigate = spyOn(TestBed.inject(HypermediaClientService), 'NavigateToApiPath');
    queryParams.next({ apiPath: ['https://example.com/initial'] });

    fixture = TestBed.createComponent(HypermediaControlComponent);
    component = fixture.componentInstance;

    expect(navigate).toHaveBeenCalledTimes(1);
    if (navigate.calls.count() > 0) {
      expect(navigate.calls.mostRecent().args[0].fullPath).toEqual(['https://example.com/initial']);
    }
  });

  describe('subscription cleanup', () => {
    it('stops handling query parameters after the component is destroyed', () => {
      const navigate = spyOn(TestBed.inject(HypermediaClientService), 'NavigateToApiPath');
      queryParams.next({ apiPath: ['https://example.com/first'] });
      expect(navigate).toHaveBeenCalledTimes(1);
      expect(navigate.calls.mostRecent().args[0].fullPath).toEqual(['https://example.com/first']);
      navigate.calls.reset();

      fixture.destroy();
      queryParams.next({ apiPath: ['https://example.com/second'] });

      expect(navigate).not.toHaveBeenCalled();
    });

    it('stops applying navigation restrictions after the component is destroyed', () => {
      const store = TestBed.inject(Store);
      const navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
      store.dispatch(updateEntryPoint({ newEntryPoint: { path: 'my-api' } }));
      store.dispatch(updateAppConfig({ newConfig: new AppConfig({ onlyAllowConfiguredEntryPoints: true }) }));
      expect(navigate).not.toHaveBeenCalled();

      store.dispatch(updateEntryPoint({ newEntryPoint: {} }));
      expect(navigate).toHaveBeenCalledWith(['']);
      store.dispatch(updateEntryPoint({ newEntryPoint: { path: 'my-api' } }));
      navigate.calls.reset();

      fixture.destroy();
      store.dispatch(updateEntryPoint({ newEntryPoint: {} }));

      expect(navigate).not.toHaveBeenCalled();
    });

    it('stops handling exit events after the component is destroyed', async () => {
      const events = TestBed.inject(GlobalNavigationEvents);
      const exitApi = spyOn(component, 'exitApi').and.resolveTo();
      await events.emitExitApi();
      expect(exitApi).toHaveBeenCalledTimes(1);
      exitApi.calls.reset();

      fixture.destroy();
      await events.emitExitApi();

      expect(exitApi).not.toHaveBeenCalled();
    });
  });

  it('updates and hides the displayed user name when the auth signal changes', async () => {
    const element = fixture.nativeElement as HTMLElement;
    authUserName.set('Alice Example');
    await fixture.whenStable();
    expect(element.querySelector('.headerMenue')?.textContent).toContain('Alice Example');

    authUserName.set('Bob Example');
    await fixture.whenStable();
    expect(element.querySelector('.headerMenue')?.textContent).toContain('Bob Example');
    expect(element.querySelector('.headerMenue')?.textContent).not.toContain('Alice Example');

    authUserName.set(undefined);
    await fixture.whenStable();
    expect(element.querySelector('.headerMenue')?.textContent).not.toContain('Bob Example');
  });

  describe('store signals', () => {
    let store: Store<{
      appSettings: AppSettings;
      appConfig: AppConfig;
      currentEntryPoint: CurrentEntryPoint;
    }>;
    let state: {
      generalSettings: Signal<GeneralSettings>;
      title: Signal<string>;
      showSettingsIcon: Signal<boolean>;
      allowOnlyConfiguredEntryPoints: Signal<boolean>;
    };

    beforeEach(() => {
      store = TestBed.inject(Store);
      state = component;
    });

    function hasStoreSignals() {
      const values = [state.generalSettings, state.title, state.showSettingsIcon, state.allowOnlyConfiguredEntryPoints];
      expect(values.every(isSignal)).withContext('store-backed view state must expose signals').toBeTrue();
      return values.every(isSignal);
    }

    it('updates the title signal and rendered header when the entry point changes', async () => {
      if (!hasStoreSignals()) return;
      expect(state.title()).toBe('Hypermedia UI');

      store.dispatch(updateEntryPoint({ newEntryPoint: { title: 'My API', path: 'my-api' } }));
      expect(state.title()).toBe('My API');
      await fixture.whenStable();
      expect((fixture.nativeElement as HTMLElement).querySelector('.headerMenue')?.textContent).toContain('My API');

      store.dispatch(updateEntryPoint({ newEntryPoint: {} }));
      expect(state.title()).toBe('Hypermedia UI');
    });

    it('derives configuration flags immediately from the store', () => {
      if (!hasStoreSignals()) return;
      store.dispatch(updateEntryPoint({ newEntryPoint: { path: 'my-api' } }));
      store.dispatch(updateAppConfig({ newConfig: new AppConfig({
        disableDeveloperControls: false,
        onlyAllowConfiguredEntryPoints: false
      }) }));
      expect(state.showSettingsIcon()).toBeTrue();
      expect(state.allowOnlyConfiguredEntryPoints()).toBeTrue();

      store.dispatch(updateAppConfig({ newConfig: new AppConfig({
        disableDeveloperControls: true,
        onlyAllowConfiguredEntryPoints: true
      }) }));
      expect(state.showSettingsIcon()).toBeFalse();
      expect(state.allowOnlyConfiguredEntryPoints()).toBeFalse();
    });

    it('synchronizes effective settings with search and navigation', async () => {
      if (!hasStoreSignals()) return;
      const search = TestBed.inject(EntitySearchService);
      store.dispatch(updateAppConfig({ newConfig: new AppConfig({
        disableDeveloperControls: false, reduceUiElements: false, showSearch: true
      }) }));
      store.dispatch(updateGeneralAppSettings({ newGeneralSettings: new GeneralSettings({
        showClasses: true, showRawTab: true, showSearch: true,
        searchOptions: { ...search.options(), caseSensitive: true }
      }) }));
      component.setShowRaw(true);
      await fixture.whenStable();

      expect(state.generalSettings().showClasses).toBeTrue();
      expect(search.showClasses()).toBeTrue();
      expect(search.options().caseSensitive).toBeTrue();
      expect(search.rawMode()).toBeTrue();

      store.dispatch(updateAppConfig({ newConfig: new AppConfig({ disableDeveloperControls: true, showSearch: false }) }));
      await fixture.whenStable();
      expect(state.generalSettings().showRawTab).toBeFalse();
      expect(search.rawMode()).toBeFalse();
      expect(component.isSearchAvailable()).toBeFalse();
    });

    it('preserves the latest user settings across consecutive search option changes', () => {
      if (!hasStoreSignals()) return;
      spyOn(TestBed.inject(SettingsService), 'SaveCurrentSettings');
      const settings = new GeneralSettings({ showRawTab: true, showSearch: true });
      store.dispatch(updateGeneralAppSettings({ newGeneralSettings: settings }));

      component.setSearchOption('caseSensitive', true);
      component.setSearchOption('regex', true);

      const current = store.selectSignal(value => value.appSettings.generalSettings)();
      expect(current.searchOptions.caseSensitive).toBeTrue();
      expect(current.searchOptions.regex).toBeTrue();
      expect(current.showRawTab).toBeTrue();
      expect(current.showSearch).toBeTrue();
    });
  });

  function responseState() {
    return TestBed.inject(HypermediaClientService) as unknown as HypermediaClientServiceMock;
  }

  it('skips unchanged view bindings during an unrelated application tick', async () => {
    responseState().navPaths.set(['https://example.com/api']);
    await fixture.whenStable();
    const getUrlShortName = spyOn(component, 'getUrlShortName').and.callThrough();

    TestBed.tick();

    expect(getUrlShortName).not.toHaveBeenCalled();
    expect((fixture.nativeElement as HTMLElement).querySelector('.breadcrumb-text')?.textContent?.trim()).toBe('api');
  });

  describe('computed view state', () => {
    let state: {
      CurrentHost: Signal<string>;
      CurrentEntryPoint: Signal<string>;
      IsInsecureConnection: Signal<boolean>;
      isSearchAvailable: Signal<boolean>;
      showRaw: Signal<boolean>;
    };

    beforeEach(() => {
      state = component;
    });

    function hasDerivedSignals() {
      const values = [state.CurrentHost, state.CurrentEntryPoint, state.IsInsecureConnection, state.isSearchAvailable, state.showRaw];
      expect(values.every(isSignal)).withContext('derived view state must expose signals').toBeTrue();
      return values.every(isSignal);
    }

    it('derives host information immediately without waiting for effects', () => {
      if (!hasDerivedSignals()) return;
      const response = responseState();
      expect(state.CurrentHost()).toBe('');
      expect(state.CurrentEntryPoint()).toBe('');
      expect(state.IsInsecureConnection()).toBeFalse();

      response.navPaths.set(['http://example.com:8080/api']);
      expect(state.CurrentHost()).toBe('example.com:8080');
      expect(state.CurrentEntryPoint()).toBe('http://example.com:8080/api');
      expect(state.IsInsecureConnection()).toBeTrue();

      response.navPaths.set(['https://secure.example.com/api']);
      expect(state.CurrentHost()).toBe('secure.example.com');
      expect(state.IsInsecureConnection()).toBeFalse();

      response.navPaths.set([]);
      expect(state.CurrentHost()).toBe('');
      expect(state.CurrentEntryPoint()).toBe('');
      expect(state.IsInsecureConnection()).toBeFalse();
    });

    const searchCases = [
      { name: 'unknown content type', contentType: undefined, rawAllowed: true, raw: false, search: true, available: true },
      { name: 'case-insensitive Siren content type', contentType: MediaTypes.Siren.toUpperCase(), rawAllowed: true, raw: false, search: true, available: true },
      { name: 'non-Siren entity view', contentType: 'text/plain', rawAllowed: true, raw: false, search: true, available: false },
      { name: 'raw view for non-Siren content', contentType: 'text/plain', rawAllowed: true, raw: true, search: true, available: true },
      { name: 'disabled raw tab', contentType: 'text/plain', rawAllowed: false, raw: true, search: true, available: false },
      { name: 'disabled search even in raw view', contentType: 'text/plain', rawAllowed: true, raw: true, search: false, available: false },
    ];

    for (const testCase of searchCases) {
      it(`derives search availability for ${testCase.name}`, async () => {
        if (!hasDerivedSignals()) return;
        const store = TestBed.inject(Store);
        store.dispatch(updateAppConfig({ newConfig: new AppConfig({
          disableDeveloperControls: false, reduceUiElements: false, showSearch: true
        }) }));
        store.dispatch(updateGeneralAppSettings({ newGeneralSettings: new GeneralSettings({
          showRawTab: testCase.rawAllowed, showSearch: testCase.search
        }) }));
        responseState().contentType.set(testCase.contentType);
        component.setShowRaw(testCase.raw);

        expect(state.showRaw()).toBe(testCase.raw);
        expect(state.isSearchAvailable()).toBe(testCase.available);
        await fixture.whenStable();
        expect(!!(fixture.nativeElement as HTMLElement).querySelector('.search-box')).toBe(testCase.available);
      });
    }

    it('synchronizes search and embedded navigation when the raw-view signal changes', async () => {
      if (!hasDerivedSignals()) return;
      const store = TestBed.inject(Store);
      store.dispatch(updateAppConfig({ newConfig: new AppConfig({ disableDeveloperControls: false, reduceUiElements: false }) }));
      store.dispatch(updateGeneralAppSettings({ newGeneralSettings: new GeneralSettings({ showRawTab: true }) }));
      const entity = new SirenClientObject();
      entity.embeddedEntities = [{ ...new SirenClientObject(), relations: [] }];
      responseState().hypermediaObject.set(entity);
      const navigation = TestBed.inject(EmbeddedNavigationService);
      const search = TestBed.inject(EntitySearchService);
      await fixture.whenStable();
      expect(navigation.itemCount()).toBe(1);
      expect(search.rawMode()).toBeFalse();

      component.setShowRaw(true);
      await fixture.whenStable();
      expect(navigation.itemCount()).toBe(0);
      expect(search.rawMode()).toBeTrue();

      component.setShowRaw(false);
      await fixture.whenStable();
      expect(navigation.itemCount()).toBe(1);
      expect(search.rawMode()).toBeFalse();
    });
  });

  it('updates entity search and resets navigation when the entity changes', async () => {
    const state = responseState();
    const search = TestBed.inject(EntitySearchService);
    const navigation = TestBed.inject(EmbeddedNavigationService);
    navigation.setItemCount(1);
    navigation.select(0);
    search.query.set('Unique title');
    const entity = new SirenClientObject();
    entity.title = 'Unique title';
    entity.embeddedEntities = [{ ...new SirenClientObject(), relations: [] }];

    state.hypermediaObject.set(entity);
    await fixture.whenStable();

    expect(search.hits().length).toBe(1);
    expect(navigation.currentIndex()).toBe(-1);
    expect(navigation.itemCount()).toBe(1);

    state.contentType.set('text/plain');
    await fixture.whenStable();
    expect(navigation.itemCount()).toBe(0);

    state.contentType.set(MediaTypes.Siren);
    await fixture.whenStable();
    expect(navigation.itemCount()).toBe(1);
  });

  it('updates raw search when the response changes', async () => {
    const state = responseState();
    const search = TestBed.inject(EntitySearchService);
    component.setShowRaw(true);
    search.rawMode.set(true);
    search.query.set('Unique value');

    state.rawObject.set({ message: 'Unique value' });
    await fixture.whenStable();

    expect(search.hits().length).toBe(1);
  });

  it('updates host information and search availability from response signals', async () => {
    const state = responseState();

    state.navPaths.set(['http://example.com/api']);
    state.contentType.set('text/plain');
    await fixture.whenStable();

    expect(component.CurrentHost()).toBe('example.com');
    expect(component.CurrentEntryPoint()).toBe('http://example.com/api');
    expect(component.IsInsecureConnection()).toBeTrue();
    expect(component.isSearchAvailable()).toBeFalse();

    state.navPaths.set([]);
    state.contentType.set(MediaTypes.Siren);
    await fixture.whenStable();

    expect(component.CurrentHost()).toBe('');
    expect(component.IsInsecureConnection()).toBeFalse();
    expect(component.isSearchAvailable()).toBeTrue();
  });
});

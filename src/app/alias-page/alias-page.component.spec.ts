import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, Params, UrlSegment } from '@angular/router';
import { Store } from '@ngrx/store';
import { BehaviorSubject } from 'rxjs';
import { AliasPageComponent } from './alias-page.component';
import { importStore } from '../store/store-module';
import { AppConfig, ConfiguredEntryPoint } from 'src/app.config.service';
import { updateAppConfig } from '../store/appconfig.actions';
import { CurrentEntryPoint } from '../store/entrypoint.reducer';
import { HypermediaClientService } from '../hypermedia-view/hypermedia-client.service';
import { provideHypermediaClientServiceMock } from '../test/HypermediaClientServiceMock';

describe('AliasPageComponent', () => {
  let fixture: ComponentFixture<AliasPageComponent>;
  let url: BehaviorSubject<UrlSegment[]>;
  let queryParams: BehaviorSubject<Params>;
  let navigate: jasmine.Spy;
  let store: Store<{ appConfig: AppConfig; currentEntryPoint: CurrentEntryPoint }>;

  const entryPoint = new ConfiguredEntryPoint({
    alias: 'known', title: 'Known API', entryPointUri: 'https://example.org/api'
  });

  beforeEach(async () => {
    url = new BehaviorSubject([new UrlSegment('known', {})]);
    queryParams = new BehaviorSubject<Params>({});
    await TestBed.configureTestingModule({
      imports: [AliasPageComponent, importStore()],
      providers: [
        { provide: ActivatedRoute, useValue: { url, queryParams } },
        provideHypermediaClientServiceMock(),
        provideZonelessChangeDetection()
      ]
    })
      // Keep the actual template and icon, excluding unrelated module providers.
      .overrideComponent(AliasPageComponent, { set: { imports: [MatIconModule] } })
      .compileComponents();

    store = TestBed.inject(Store);
    store.dispatch(updateAppConfig({ newConfig: new AppConfig({ configuredEntryPoints: [entryPoint] }) }));
    // Keep redirectToHuiPage and NgRx real; replace only the client/navigation boundary.
    navigate = spyOn(TestBed.inject(HypermediaClientService), 'NavigateToApiPath');
    fixture = TestBed.createComponent(AliasPageComponent);
    fixture.autoDetectChanges();
  });

  it('redirects a known alias and updates the current entry point', async () => {
    await fixture.whenStable();
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(navigate.calls.mostRecent().args[0].fullPath).toEqual(['https://example.org/api']);
    expect(navigate.calls.mostRecent().args[1]).toEqual({ inplace: true });
    expect(store.selectSignal(state => state.currentEntryPoint)()).toEqual({
      title: 'Known API', path: 'known', entryPoint: 'https://example.org/api'
    });
    expect(fixture.nativeElement.querySelector('p')).toBeNull();
  });

  it('processes current route parameters during construction before the first render', () => {
    fixture.destroy();
    queryParams.next({ apiPath: 'https://example.org/api/items' });
    navigate.calls.reset();
    fixture = TestBed.createComponent(AliasPageComponent);
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(navigate.calls.mostRecent().args[0].fullPath).toEqual([
      'https://example.org/api', 'https://example.org/api/items'
    ]);
  });

  it('renders an unknown-alias error after a route-only update under zoneless detection', async () => {
    await fixture.whenStable();
    navigate.calls.reset();
    url.next([new UrlSegment('missing', {})]);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('p')?.textContent).toBe('Route "/missing" is not registered.');
    expect(navigate).not.toHaveBeenCalled();
  });

  it('renders an error when a store-only config update removes the alias', async () => {
    await fixture.whenStable();
    navigate.calls.reset();
    store.dispatch(updateAppConfig({ newConfig: new AppConfig({ configuredEntryPoints: [] }) }));
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('p')?.textContent).toBe('Route "/known" is not registered.');
    expect(navigate).not.toHaveBeenCalled();
  });

  it('redirects with updated query parameters while retaining the configured entry point', async () => {
    await fixture.whenStable();
    navigate.calls.reset();
    queryParams.next({ apiPath: ['https://example.org/api/items', 'https://example.org/api/items/42'] });
    await fixture.whenStable();
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(navigate.calls.mostRecent().args[0].fullPath).toEqual([
      'https://example.org/api', 'https://example.org/api/items', 'https://example.org/api/items/42'
    ]);
  });

  it('redirects with changed entry point configuration', async () => {
    await fixture.whenStable();
    navigate.calls.reset();
    const replacement = new ConfiguredEntryPoint({
      alias: 'known', title: 'Replacement API', entryPointUri: 'https://replacement.org/api'
    });
    store.dispatch(updateAppConfig({ newConfig: new AppConfig({ configuredEntryPoints: [replacement] }) }));
    await fixture.whenStable();
    expect(navigate.calls.mostRecent().args[0].fullPath).toEqual(['https://replacement.org/api']);
    expect(store.selectSignal(state => state.currentEntryPoint)()).toEqual({
      title: 'Replacement API', path: 'known', entryPoint: 'https://replacement.org/api'
    });
  });

  it('uses the last URL segment as the alias', async () => {
    await fixture.whenStable();
    navigate.calls.reset();
    url.next([new UrlSegment('prefix', {}), new UrlSegment('known', {})]);
    await fixture.whenStable();
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(navigate.calls.mostRecent().args[0].fullPath).toEqual(['https://example.org/api']);
  });

  it('clears the error display after a later successful alias redirect', async () => {
    await fixture.whenStable();
    url.next([new UrlSegment('missing', {})]);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('p')?.textContent).toBe('Route "/missing" is not registered.');
    navigate.calls.reset();
    url.next([new UrlSegment('known', {})]);
    await fixture.whenStable();
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('p')).toBeNull();
  });

  it('updates the displayed error with the full path of the current unregistered route', async () => {
    await fixture.whenStable();
    url.next([new UrlSegment('prefix', {}), new UrlSegment('missing', {})]);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('p')?.textContent).toBe('Route "/prefix/missing" is not registered.');
    url.next([new UrlSegment('another', {})]);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('p')?.textContent).toBe('Route "/another" is not registered.');
  });

  it('presents a centered alert with a red error icon', async () => {
    await fixture.whenStable();
    url.next([new UrlSegment('missing', {})]);
    await fixture.whenStable();
    const alert = fixture.nativeElement.querySelector('[role="alert"]') as HTMLElement | null;
    expect(alert).not.toBeNull();
    const icon = alert?.querySelector('mat-icon');
    expect(icon?.textContent).toBe('error_outline');
    expect(icon?.getAttribute('aria-hidden')).toBe('true');
    if (!alert || !icon) return;
    const color = getComputedStyle(icon).color.match(/\d+/g)!.map(Number);
    expect(color[0]).toBeGreaterThan(color[1]);
    expect(color[0]).toBeGreaterThan(color[2]);
    const host = fixture.nativeElement.getBoundingClientRect();
    const content = alert.getBoundingClientRect();
    expect(host.height).toBeGreaterThanOrEqual(window.innerHeight);
    expect(Math.abs(content.left + content.width / 2 - host.left - host.width / 2)).toBeLessThan(2);
    expect(Math.abs(content.top + content.height / 2 - host.top - host.height / 2)).toBeLessThan(2);
  });

  it('renders route markup as text rather than HTML', async () => {
    await fixture.whenStable();
    url.next([new UrlSegment('<img src=x onerror="alert(1)">', {})]);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('p')?.textContent).toBe('Route "/<img src=x onerror="alert(1)">" is not registered.');
    expect(fixture.nativeElement.querySelector('img')).toBeNull();
  });

  it('stops processing route and store updates after destruction', async () => {
    await fixture.whenStable();
    fixture.destroy();
    navigate.calls.reset();
    queryParams.next({ apiPath: 'https://example.org/api/items' });
    url.next([new UrlSegment('known', {})]);
    store.dispatch(updateAppConfig({ newConfig: new AppConfig({ configuredEntryPoints: [entryPoint] }) }));
    expect(navigate).not.toHaveBeenCalled();
  });
});

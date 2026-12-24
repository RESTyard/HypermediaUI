import { ApplicationRef, NO_ERRORS_SCHEMA, provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Store } from '@ngrx/store';

import { EntityViewComponent } from './entity-view.component';
import { importStore } from 'src/app/store/store-module';
import { updateAppConfig } from 'src/app/store/appconfig.actions';
import { updateGeneralAppSettings } from 'src/app/store/appsettings.actions';
import { AppConfig } from 'src/app.config.service';
import { GeneralSettings } from 'src/app/settings/app-settings';
import { SirenClientObject } from '../siren-parser/siren-client-object';
import { SearchHighlightComponent } from '../search/search-highlight.component';

describe('EntityViewComponent', () => {
  let component: EntityViewComponent;
  let fixture: ComponentFixture<EntityViewComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [
        EntityViewComponent,
        SearchHighlightComponent,
      ],
      imports: [
        importStore(),
      ],
      providers: [
        provideZonelessChangeDetection()
      ],
      // Nested link/action/property views are outside this component's isolated tests.
      schemas: [NO_ERRORS_SCHEMA]
    })
    .compileComponents();
    const store = TestBed.inject(Store);
    store.dispatch(updateAppConfig({ newConfig: new AppConfig({ disableDeveloperControls: false }) }));
    store.dispatch(updateGeneralAppSettings({ newGeneralSettings: new GeneralSettings({
      showClasses: false, showEmptyLinks: false, showEmptyActions: false, showEmptyEntities: false
    }) }));
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(EntityViewComponent);
    component = fixture.componentInstance;
    fixture.autoDetectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('renders empty sections after a store-only settings update under zoneless detection', async () => {
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('app-link-view')).toBeNull();
    expect(fixture.nativeElement.querySelector('app-actions-view')).toBeNull();
    expect(fixture.nativeElement.querySelector('app-embedded-entity-view')).toBeNull();

    TestBed.inject(Store).dispatch(updateGeneralAppSettings({ newGeneralSettings: new GeneralSettings({
      showEmptyLinks: true, showEmptyActions: true, showEmptyEntities: true
    }) }));
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('app-link-view')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('app-actions-view')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('app-embedded-entity-view')).not.toBeNull();
  });

  it('applies developer-control restrictions after a store-only config update', async () => {
    TestBed.inject(Store).dispatch(updateGeneralAppSettings({ newGeneralSettings: new GeneralSettings({ showClasses: true }) }));
    fixture.componentRef.setInput('entity', Object.assign(new SirenClientObject(), { classes: ['alpha', 'beta'] }));
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Classes: alpha,beta');

    TestBed.inject(Store).dispatch(updateAppConfig({ newConfig: new AppConfig({ disableDeveloperControls: true }) }));
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).not.toContain('Classes:');
  });

  it('updates title, classes and search targets when entity inputs are replaced', async () => {
    TestBed.inject(Store).dispatch(updateGeneralAppSettings({ newGeneralSettings: new GeneralSettings({ showClasses: true }) }));
    fixture.componentRef.setInput('entity', Object.assign(new SirenClientObject(), { title: 'First', classes: ['one'] }));
    fixture.componentRef.setInput('entityKey', 'embedded:1');
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('.entityTitle').textContent).toBe('First');
    expect(fixture.nativeElement.textContent).toContain('Classes: one');
    const firstTarget = fixture.nativeElement.querySelector('.entityTitle').getAttribute('data-search-target');

    fixture.componentRef.setInput('entity', Object.assign(new SirenClientObject(), { title: 'Second', classes: ['two', 'three'] }));
    fixture.componentRef.setInput('entityKey', 'embedded:2');
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('.entityTitle').textContent).toBe('Second');
    expect(fixture.nativeElement.textContent).toContain('Classes: two,three');
    expect(fixture.nativeElement.querySelector('.entityTitle').getAttribute('data-search-target')).not.toBe(firstTarget);

    fixture.componentRef.setInput('showTitle', false);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('.entityTitle')).toBeNull();
  });

  it('renders an empty entity with the default title visibility', async () => {
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('.entityTitle').textContent).toBe('');
    expect(fixture.nativeElement.querySelector('app-property-tree')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('app-link-view')).toBeNull();
  });

  it('skips unchanged views during an application tick', async () => {
    await fixture.whenStable();
    const renderTarget = spyOn<any>(component, 'entityTitleTarget').and.callThrough();
    TestBed.inject(ApplicationRef).tick();
    expect(renderTarget).not.toHaveBeenCalled();
  });
});

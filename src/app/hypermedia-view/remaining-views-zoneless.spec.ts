import { ErrorHandler, Type, provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { MatExpansionPanel } from '@angular/material/expansion';
import { Store } from '@ngrx/store';
import { HypermediaViewModule } from './hypermedia-view.module';
import { importStore } from '../store/store-module';
import { SettingsService } from '../settings/services/settings.service';
import { GeneralSettings } from '../settings/app-settings';
import { updateGeneralAppSettings } from '../store/appsettings.actions';
import { AppConfig } from '../../app.config.service';
import { updateAppConfig } from '../store/appconfig.actions';
import { provideHypermediaClientServiceMock } from '../test/HypermediaClientServiceMock';
import { LinkViewComponent } from './link-view/link-view.component';
import { EmbeddedEntityViewComponent } from './embedded-entity-view/embedded-entity-view.component';
import { NonSirenViewComponent } from './non-siren-view/non-siren-view.component';
import { PropertyTreeComponent } from './property-tree/property-tree.component';
import { PageNavigationComponent } from './page-navigation/page-navigation.component';
import { ActionsViewComponent } from './actions-view/actions-view.component';
import { HypermediaLink } from './siren-parser/hypermedia-link';
import { EmbeddedEntity } from './siren-parser/embedded-entity';
import { HypermediaAction } from './siren-parser/hypermedia-action';
import { PropertyInfo, PropertyTypes } from './siren-parser/property-info';
import { SirenClientObject } from './siren-parser/siren-client-object';
import { EntitySearchService } from './search/entity-search.service';
import { EmbeddedNavigationService } from './page-navigation/embedded-navigation.service';

describe('Remaining hypermedia views under zoneless change detection', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HypermediaViewModule, importStore(), NoopAnimationsModule],
      providers: [provideZonelessChangeDetection(), provideHypermediaClientServiceMock(),
        { provide: ErrorHandler, useClass: ErrorHandler }, { provide: SettingsService, useValue: {} }]
    }).compileComponents();
    TestBed.inject(Store).dispatch(updateAppConfig({ newConfig: new AppConfig({ disableDeveloperControls: false, reduceUiElements: false }) }));
  });

  async function create<T>(type: Type<T>, inputs: Record<string, unknown> = {}): Promise<ComponentFixture<T>> {
    const fixture = TestBed.createComponent(type);
    for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    return fixture;
  }

  it('updates link dropdown visibility from the store without a manual tick', async () => {
    const link = { relations: ['self'], url: 'https://example.com', type: undefined } as unknown as HypermediaLink;
    const fixture = await create(LinkViewComponent, { links: [link] });
    expect(fixture.nativeElement.querySelector('.dropdown-button')).not.toBeNull();
    TestBed.inject(Store).dispatch(updateGeneralAppSettings({ newGeneralSettings: new GeneralSettings({ showLinkDropdown: false }) }));
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('.dropdown-button')).toBeNull();
    expect(fixture.nativeElement.querySelector('app-search-highlight')?.textContent).not.toBe('');
  });

  it('updates embedded classes and toggles real panels through navigation requests', async () => {
    const entity = new EmbeddedEntity();
    entity.classes = ['customer'];
    const fixture = await create(EmbeddedEntityViewComponent, { embeddedEntities: [entity] });
    expect(fixture.nativeElement.querySelector('mat-panel-description')).toBeNull();
    TestBed.inject(Store).dispatch(updateGeneralAppSettings({ newGeneralSettings: new GeneralSettings({ showClasses: true }) }));
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('mat-panel-description')?.textContent).toContain('customer');
    const panel = fixture.debugElement.query(By.directive(MatExpansionPanel)).componentInstance as MatExpansionPanel;
    const navigation = TestBed.inject(EmbeddedNavigationService);
    navigation.setItemCount(1);
    navigation.select(0);
    navigation.toggleCurrent();
    await fixture.whenStable();
    expect(panel.expanded).toBeTrue();
    expect(fixture.nativeElement.querySelector('app-entity-view')).not.toBeNull();
    fixture.componentRef.setInput('entityKey', 'nested');
    await fixture.whenStable();
    navigation.toggleCurrent();
    await fixture.whenStable();
    expect(panel.expanded).toBeTrue();
  });

  it('switches between the real text, JSON and empty previews on input changes', async () => {
    const blob = new Blob(['Hello']);
    const read = spyOn(blob, 'text').and.callThrough();
    const fixture = await create(NonSirenViewComponent, { contentType: 'text/plain', rawContent: blob });
    await read.calls.mostRecent().returnValue;
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('app-text-preview')?.textContent).toContain('Hello');
    fixture.componentRef.setInput('contentType', 'application/json');
    fixture.componentRef.setInput('rawContent', { message: 'JSON message' });
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('app-text-preview')).toBeNull();
    expect(fixture.nativeElement.querySelector('app-json-preview')?.textContent).toContain('JSON message');
    fixture.componentRef.setInput('contentType', undefined);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('app-json-preview')).toBeNull();
  });

  it('rebuilds the rendered property tree when the entity key changes and expands search ancestors', async () => {
    const properties = [new PropertyInfo('customer', { city: 'London' }, PropertyTypes.object)];
    const entity = new SirenClientObject();
    entity.properties = properties;
    const search = TestBed.inject(EntitySearchService);
    search.setEntity(entity);
    const fixture = await create(PropertyTreeComponent, { propertyContainer: properties });
    search.query.set('London');
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('mat-tree')?.textContent).toContain('London');
    fixture.componentRef.setInput('entityKey', 'nested');
    await fixture.whenStable();
    expect(fixture.componentInstance.treeControl.dataNodes.every(node => node.searchTarget.includes('nested'))).toBeTrue();
    fixture.componentRef.setInput('propertyContainer', []);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('.tree-header-toolbar')).toBeNull();
    expect(fixture.nativeElement.querySelectorAll('mat-tree-node').length).toBe(0);
  });

  it('updates navigation buttons when navigation signals and scroll-only input change', async () => {
    const fixture = await create(PageNavigationComponent);
    expect(fixture.nativeElement.querySelector('nav')).toBeNull();
    TestBed.inject(EmbeddedNavigationService).setItemCount(2);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelectorAll('button').length).toBe(4);
    fixture.componentRef.setInput('scrollOnly', true);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelectorAll('button').length).toBe(2);
  });

  it('renders action input changes through the actual action child', async () => {
    const fixture = await create(ActionsViewComponent);
    const action = new HypermediaAction();
    action.title = 'Run action';
    fixture.componentRef.setInput('actions', [action]);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('app-parameterless-action-view')?.textContent).toContain('Run action');
  });
});

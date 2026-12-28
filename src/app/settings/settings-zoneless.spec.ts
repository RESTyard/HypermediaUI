import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { MatExpansionPanel } from '@angular/material/expansion';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { Store } from '@ngrx/store';
import { SettingsModule } from './settings.module';
import { SettingsService } from './services/settings.service';
import { importStore } from '../store/store-module';
import { AppConfig } from '../../app.config.service';
import { updateAppConfig } from '../store/appconfig.actions';
import { addSite, updateSiteUrl } from '../store/appsettings.actions';
import { GeneralSettingsPageComponent } from './general-settings-page/general-settings-page.component';
import { SiteSettingsPageComponent } from './site-settings-page/site-settings-page.component';
import { SiteSettingsComponent } from './site-settings/site-settings.component';
import { SettingsMenuComponent } from './settings-menu/settings-menu.component';
import { MatDialog } from '@angular/material/dialog';

describe('Settings components under zoneless change detection', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SettingsModule, importStore(), NoopAnimationsModule],
      providers: [provideZonelessChangeDetection(), { provide: SettingsService, useValue: { SaveCurrentSettings() {} } }]
    }).compileComponents();
  });

  it('updates general settings visibility when app configuration changes outside a template event', async () => {
    const fixture = TestBed.createComponent(GeneralSettingsPageComponent);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('mat-slide-toggle')).toBeNull();
    TestBed.inject(Store).dispatch(updateAppConfig({ newConfig: new AppConfig({ disableDeveloperControls: false }) }));
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelectorAll('mat-slide-toggle').length).toBe(12);
  });

  it('stops dispatching general setting edits after the component is destroyed', async () => {
    const fixture = TestBed.createComponent(GeneralSettingsPageComponent);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    const dispatch = spyOn(TestBed.inject(Store), 'dispatch');
    fixture.destroy();
    fixture.componentInstance.showClasses.setValue(true);
    expect(dispatch).not.toHaveBeenCalled();
  });

  it('renders externally added sites and keeps the panel instance when a host is renamed', async () => {
    const fixture = TestBed.createComponent(SiteSettingsPageComponent);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    const store = TestBed.inject(Store);
    store.dispatch(addSite({ siteUrl: 'old.example.com' }));
    await fixture.whenStable();
    const site = fixture.debugElement.queryAll(By.directive(SiteSettingsComponent))[1];
    expect(site).toBeDefined();
    if (!site) return;
    const panel = site.query(By.directive(MatExpansionPanel)).componentInstance as MatExpansionPanel;
    panel.open();
    await fixture.whenStable();
    fixture.componentInstance.renameSiteId({ previousSiteUrl: 'old.example.com', newSiteUrl: 'new.example.com' });
    store.dispatch(updateSiteUrl({ previousSiteUrl: 'old.example.com', newSiteUrl: 'new.example.com' }));
    await fixture.whenStable();
    const renamed = fixture.debugElement.queryAll(By.directive(SiteSettingsComponent))[1];
    expect(renamed.componentInstance).toBe(site.componentInstance);
    expect(renamed.nativeElement.textContent).toContain('new.example.com');
    expect(panel.expanded).toBeTrue();
  });

  it('renders header rows added outside a template event', async () => {
    const fixture = TestBed.createComponent(SiteSettingsComponent);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    fixture.componentInstance.addHeader();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelectorAll('.headerKeyField').length).toBe(1);
    fixture.componentInstance.removeHeader(0);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelectorAll('.headerKeyField').length).toBe(0);
  });

  it('opens the real settings dialog from the menu and saves on close', async () => {
    const save = spyOn(TestBed.inject(SettingsService), 'SaveCurrentSettings');
    const fixture = TestBed.createComponent(SettingsMenuComponent);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    fixture.nativeElement.querySelector('button').click();
    await fixture.whenStable();
    const dialog = TestBed.inject(MatDialog);
    expect(dialog.openDialogs.length).toBe(1);
    expect(document.querySelector('mat-dialog-container')?.textContent).toContain('Settings');
    dialog.openDialogs[0].close();
    await fixture.whenStable();
    expect(save).toHaveBeenCalledTimes(1);
    expect(dialog.openDialogs.length).toBe(0);
  });
});

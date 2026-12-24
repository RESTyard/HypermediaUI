import { waitForAsync, ComponentFixture, TestBed } from '@angular/core/testing';

import { MainPageComponent } from './main-page.component';
import { provideHypermediaClientServiceMock } from '../test/HypermediaClientServiceMock';
import { importStore } from '../store/store-module';
import { provideZonelessChangeDetection } from '@angular/core';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { ReactiveFormsModule } from '@angular/forms';
import { SettingsModule } from '../settings/settings.module';
import { SettingsService } from '../settings/services/settings.service';
import { Store } from '@ngrx/store';
import { AppConfig, ConfiguredEntryPoint } from '../../app.config.service';
import { updateAppConfig } from '../store/appconfig.actions';
import { HypermediaClientService } from '../hypermedia-view/hypermedia-client.service';

describe('MainPageComponent', () => {
  let component: MainPageComponent;
  let fixture: ComponentFixture<MainPageComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [
        MainPageComponent
      ],
      imports: [
        importStore(),
        MatToolbarModule, MatInputModule, MatIconModule, MatButtonModule, ReactiveFormsModule, SettingsModule,
      ],
      providers: [
        provideHypermediaClientServiceMock(),
        provideZonelessChangeDetection(),
        { provide: SettingsService, useValue: {} },
      ],
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(MainPageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('updates the settings menu from app configuration without a manual tick', async () => {
    fixture.autoDetectChanges();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('app-settings-menu')).toBeNull();
    TestBed.inject(Store).dispatch(updateAppConfig({ newConfig: new AppConfig({ disableDeveloperControls: false }) }));
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('app-settings-menu')).not.toBeNull();
  });

  it('updates navigation availability after a programmatic URL edit', async () => {
    fixture.autoDetectChanges();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('.navigateButton').disabled).toBeTrue();
    component.urlFormControl.setValue('https://example.com/api');
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('.navigateButton').disabled).toBeFalse();
  });

  it('does not redirect on configuration changes after destruction', async () => {
    fixture.autoDetectChanges();
    await fixture.whenStable();
    const navigate = spyOn(TestBed.inject(HypermediaClientService), 'NavigateToApiPath');
    fixture.destroy();
    TestBed.inject(Store).dispatch(updateAppConfig({ newConfig: new AppConfig({
      onlyAllowConfiguredEntryPoints: true,
      configuredEntryPoints: [new ConfiguredEntryPoint({ entryPointUri: 'https://example.com/api' })]
    }) }));
    expect(navigate).not.toHaveBeenCalled();
  });
});

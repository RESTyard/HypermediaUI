import { ApplicationRef, provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ClipboardModule, ClipboardService } from 'ngx-clipboard';
import { NgxJsonViewerComponent, NgxJsonViewerModule } from 'ngx-json-viewer';

import { RawViewComponent } from './raw-view.component';
import { EmbeddedNavigationService } from '../page-navigation/embedded-navigation.service';
import { EntitySearchService } from '../search/entity-search.service';

describe('RawViewComponent', () => {
  let component: RawViewComponent;
  let fixture: ComponentFixture<RawViewComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [RawViewComponent],
      imports: [MatButtonModule, MatIconModule, MatTooltipModule, ClipboardModule, NgxJsonViewerModule],
      providers: [provideZonelessChangeDetection()]
    })
    .compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(RawViewComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('rawObject', { nested: { value: 42 } });
    fixture.autoDetectChanges();
  });

  function viewer(): NgxJsonViewerComponent {
    return fixture.debugElement.query(By.directive(NgxJsonViewerComponent)).componentInstance;
  }

  it('renders the initial JSON with two expanded levels', async () => {
    await fixture.whenStable();
    expect(viewer().expanded).toBeTrue();
    expect(viewer().depth).toBe(2);
    expect(fixture.nativeElement.querySelector('ngx-json-viewer').textContent).toContain('value');
  });

  it('collapses the real viewer after a navigation-only request under zoneless detection', async () => {
    await fixture.whenStable();
    TestBed.inject(EmbeddedNavigationService).collapseAll();
    await fixture.whenStable();
    expect(viewer().expanded).toBeFalse();
  });

  it('expands all levels after a navigation-only request under zoneless detection', async () => {
    await fixture.whenStable();
    fixture.nativeElement.querySelector('[aria-label="Collapse all"]').click();
    await fixture.whenStable();
    expect(viewer().expanded).toBeFalse();

    TestBed.inject(EmbeddedNavigationService).expandAll();
    await fixture.whenStable();
    expect(viewer().expanded).toBeTrue();
    expect(viewer().depth).toBe(-1);
  });

  it('updates the viewer when expansion methods are invoked outside template events', async () => {
    await fixture.whenStable();
    component.onExpand();
    await fixture.whenStable();
    expect(viewer().depth).toBe(-1);
    component.onCollapse();
    await fixture.whenStable();
    expect(viewer().expanded).toBeFalse();
    component.onDefaultDepth();
    await fixture.whenStable();
    expect(viewer().expanded).toBeTrue();
    expect(viewer().depth).toBe(2);
  });

  it('preserves the selected depth when the toolbar collapses the tree', async () => {
    await fixture.whenStable();
    fixture.nativeElement.querySelector('[aria-label="Expand all"]').click();
    await fixture.whenStable();
    fixture.nativeElement.querySelector('[aria-label="Collapse all"]').click();
    await fixture.whenStable();
    expect(viewer().expanded).toBeFalse();
    expect(viewer().depth).toBe(-1);
    fixture.nativeElement.querySelector('[aria-label="Expand 2 levels"]').click();
    await fixture.whenStable();
    expect(viewer().expanded).toBeTrue();
    expect(viewer().depth).toBe(2);
  });

  it('renders replaced raw inputs', async () => {
    await fixture.whenStable();
    fixture.componentRef.setInput('rawObject', { message: 'Replacement' });
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('ngx-json-viewer').textContent).toContain('Replacement');
    expect(fixture.nativeElement.querySelector('ngx-json-viewer').textContent).not.toContain('nested');
  });

  it('copies the current input as indented JSON', async () => {
    // Mock only the browser clipboard boundary, not serialization or component behavior.
    const copy = spyOn(TestBed.inject(ClipboardService), 'copyFromContent').and.returnValue(true);
    fixture.componentRef.setInput('rawObject', { message: 'Replacement' });
    await fixture.whenStable();
    component.copyToClipBoard();
    expect(copy).toHaveBeenCalledOnceWith('{\n  "message": "Replacement"\n}');
  });

  it('switches between the JSON tree and highlighted text on search signal updates', async () => {
    await fixture.whenStable();
    const search = TestBed.inject(EntitySearchService);
    search.setRawObject({ message: 'Find me' });
    search.rawMode.set(true);
    search.query.set('Find');
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('ngx-json-viewer')).toBeNull();
    expect(fixture.nativeElement.querySelector('mark').textContent).toBe('Find');

    search.clear();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('.rawSearchText')).toBeNull();
    expect(fixture.nativeElement.querySelector('ngx-json-viewer')).not.toBeNull();
  });

  it('stops handling navigation requests after destruction', async () => {
    await fixture.whenStable();
    const expand = spyOn(component, 'onExpand').and.callThrough();
    const collapse = spyOn(component, 'onCollapse').and.callThrough();
    fixture.destroy();
    TestBed.inject(EmbeddedNavigationService).expandAll();
    TestBed.inject(EmbeddedNavigationService).collapseAll();
    expect(expand).not.toHaveBeenCalled();
    expect(collapse).not.toHaveBeenCalled();
  });

  it('skips unchanged views during an application tick', async () => {
    await fixture.whenStable();
    const renderSegments = spyOn(TestBed.inject(EntitySearchService), 'rawSegments').and.callThrough();
    TestBed.inject(ApplicationRef).tick();
    expect(renderSegments).not.toHaveBeenCalled();
  });
});

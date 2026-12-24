import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ClipboardModule } from 'ngx-clipboard';
import { NgxJsonViewerComponent, NgxJsonViewerModule } from 'ngx-json-viewer';
import { JsonPreviewComponent } from './json-preview.component';
import { RawViewComponent } from '../../raw-view/raw-view.component';

describe('JsonPreviewComponent', () => {
  let fixture: ComponentFixture<JsonPreviewComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [JsonPreviewComponent, RawViewComponent],
      imports: [MatButtonModule, MatIconModule, MatTooltipModule, ClipboardModule, NgxJsonViewerModule],
      providers: [provideZonelessChangeDetection()]
    }).compileComponents();
    fixture = TestBed.createComponent(JsonPreviewComponent);
    fixture.autoDetectChanges();
  });

  function viewer(): NgxJsonViewerComponent | undefined {
    return fixture.debugElement.query(By.directive(NgxJsonViewerComponent))?.componentInstance;
  }

  // Control only Blob I/O; parsing, nested components and templates are real.
  function pendingBlob() {
    let resolve!: (text: string) => void;
    let reject!: (error: Error) => void;
    const text = new Promise<string>((done, fail) => { resolve = done; reject = fail; });
    const blob = new Blob([], { type: 'application/json' });
    spyOn(blob, 'text').and.returnValue(text);
    return { blob, text, resolve, reject };
  }

  async function loadJson(text: string) {
    const pending = pendingBlob();
    fixture.componentRef.setInput('blob', pending.blob);
    await fixture.whenStable();
    pending.resolve(text);
    await pending.text;
    await fixture.whenStable();
  }

  it('renders no preview without input', async () => {
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('app-raw-view')).toBeNull();
  });

  it('renders parsed JSON after a delayed Blob read under zoneless detection', async () => {
    await loadJson('{"message":"Hello","value":42}');
    expect(viewer()?.json).toEqual({ message: 'Hello', value: 42 });
    expect(fixture.nativeElement.querySelector('ngx-json-viewer')?.textContent).toContain('Hello');
  });

  it('passes through objects and replaces them when the input changes', async () => {
    fixture.componentRef.setInput('blob', { message: 'First' });
    await fixture.whenStable();
    expect(viewer()?.json).toEqual({ message: 'First' });
    fixture.componentRef.setInput('blob', { message: 'Second' });
    await fixture.whenStable();
    expect(viewer()?.json).toEqual({ message: 'Second' });
    expect(fixture.nativeElement.querySelector('ngx-json-viewer')?.textContent).toContain('Second');
  });

  it('passes through array inputs', async () => {
    fixture.componentRef.setInput('blob', [{ value: 42 }]);
    await fixture.whenStable();
    expect(viewer()?.json).toEqual([{ value: 42 }]);
  });

  it('renders the existing error object for malformed JSON', async () => {
    const log = spyOn(console, 'error');
    await loadJson('invalid json');
    expect(viewer()?.json).toEqual({ error: 'Failed to parse JSON content' });
    expect(fixture.nativeElement.querySelector('ngx-json-viewer')?.textContent).toContain('Failed to parse JSON content');
    expect(log).toHaveBeenCalledWith('Error parsing JSON blob', jasmine.any(SyntaxError));
  });

  it('renders the existing error object after a Blob read rejection', async () => {
    const log = spyOn(console, 'error');
    const pending = pendingBlob();
    fixture.componentRef.setInput('blob', pending.blob);
    await fixture.whenStable();
    const error = new Error('Cannot read');
    pending.reject(error);
    await pending.text.catch(() => undefined);
    await fixture.whenStable();
    expect(viewer()?.json).toEqual({ error: 'Failed to parse JSON content' });
    expect(log).toHaveBeenCalledWith('Error parsing JSON blob', error);
  });

  it('clears the previous preview when the input is removed', async () => {
    fixture.componentRef.setInput('blob', { message: 'Previous' });
    await fixture.whenStable();
    fixture.componentRef.setInput('blob', undefined);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('app-raw-view')).toBeNull();
  });

  it('clears the preview for a non-Blob primitive input', async () => {
    fixture.componentRef.setInput('blob', { message: 'Previous' });
    await fixture.whenStable();
    fixture.componentRef.setInput('blob', 'not a Blob');
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('app-raw-view')).toBeNull();
  });

  for (const text of ['null', 'false', '0', '""']) {
    it(`preserves hidden preview for parsed ${text}`, async () => {
      await loadJson(text);
      expect(fixture.nativeElement.querySelector('app-raw-view')).toBeNull();
    });
  }

  it('passes parsed truthy primitive values to RawView', async () => {
    await loadJson('42');
    expect(viewer()?.json).toBe(42);
  });

  it('ignores an old Blob completion after a newer Blob is rendered', async () => {
    const old = pendingBlob();
    fixture.componentRef.setInput('blob', old.blob);
    await fixture.whenStable();
    await loadJson('{"message":"New"}');
    old.resolve('{"message":"Old"}');
    await old.text;
    await fixture.whenStable();
    expect(viewer()?.json).toEqual({ message: 'New' });
  });

  it('ignores an old Blob rejection after an object input replacement', async () => {
    const log = spyOn(console, 'error');
    const old = pendingBlob();
    fixture.componentRef.setInput('blob', old.blob);
    await fixture.whenStable();
    fixture.componentRef.setInput('blob', { message: 'New' });
    await fixture.whenStable();
    old.reject(new Error('Old error'));
    await old.text.catch(() => undefined);
    await fixture.whenStable();
    expect(viewer()?.json).toEqual({ message: 'New' });
    expect(log).not.toHaveBeenCalled();
  });

  it('ignores pending Blob results when the input is cleared', async () => {
    const pending = pendingBlob();
    fixture.componentRef.setInput('blob', pending.blob);
    await fixture.whenStable();
    fixture.componentRef.setInput('blob', undefined);
    await fixture.whenStable();
    pending.resolve('{"message":"Old"}');
    await pending.text;
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('app-raw-view')).toBeNull();
  });

  it('ignores pending read errors after destruction', async () => {
    const log = spyOn(console, 'error');
    const pending = pendingBlob();
    fixture.componentRef.setInput('blob', pending.blob);
    await fixture.whenStable();
    fixture.destroy();
    pending.reject(new Error('Late error'));
    await pending.text.catch(() => undefined);
    expect(log).not.toHaveBeenCalled();
  });
});

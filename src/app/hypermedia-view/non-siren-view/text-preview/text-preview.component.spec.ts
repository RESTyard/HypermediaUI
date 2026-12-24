import { ApplicationRef, provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TextPreviewComponent } from './text-preview.component';
import { MatMenuModule } from '@angular/material/menu';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

describe('TextPreviewComponent', () => {
  let component: TextPreviewComponent;
  let fixture: ComponentFixture<TextPreviewComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [TextPreviewComponent],
      imports: [MatMenuModule, MatButtonModule, MatIconModule],
      providers: [provideZonelessChangeDetection()]
    }).compileComponents();

    fixture = TestBed.createComponent(TextPreviewComponent);
    component = fixture.componentInstance;
    fixture.autoDetectChanges();
  });

  // Control only the asynchronous I/O boundary; rendering and highlighting remain real.
  function pendingBlob(type = 'text/plain') {
    let resolve!: (text: string) => void;
    let reject!: (error: Error) => void;
    const text = new Promise<string>((done, fail) => { resolve = done; reject = fail; });
    const blob = new Blob([], { type });
    const read = spyOn(blob, 'text').and.returnValue(text);
    return { blob, text, resolve, reject, read };
  }

  async function loadText(text: string, type = 'text/plain', contentType: string | undefined = type) {
    const pending = pendingBlob(type);
    fixture.componentRef.setInput('blob', pending.blob);
    fixture.componentRef.setInput('contentType', contentType);
    await fixture.whenStable();
    pending.resolve(text);
    await pending.text;
    await fixture.whenStable();
    return pending;
  }

  it('renders no content without a blob', async () => {
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('code')).toBeNull();
  });

  it('renders a delayed Blob read under zoneless detection', async () => {
    await loadText('Hello zoneless');
    expect(fixture.nativeElement.querySelector('code')?.textContent).toBe('Hello zoneless');
  });

  it('clears rendered content when the blob input is removed', async () => {
    await loadText('Previous content');
    fixture.componentRef.setInput('blob', undefined);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('code')).toBeNull();
  });

  it('renders the read error after an asynchronous rejection', async () => {
    const log = spyOn(console, 'error');
    const pending = pendingBlob();
    fixture.componentRef.setInput('blob', pending.blob);
    await fixture.whenStable();
    const error = new Error('Cannot read');
    pending.reject(error);
    await pending.text.catch(() => undefined);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('code')?.textContent).toBe('Error reading text content');
    expect(log).toHaveBeenCalledWith('Error reading text content', error);
  });

  it('hides octet-stream text until forced and escapes markup', async () => {
    await loadText('Hello <script>alert("xss")</script>', 'application/octet-stream');
    expect(fixture.nativeElement.querySelector('code')).toBeNull();
    component.toggleForceTextRendering();
    await fixture.whenStable();
    const code = fixture.nativeElement.querySelector('code');
    expect(code?.textContent).toBe('Hello <script>alert("xss")</script>');
    expect(code?.querySelector('script')).toBeNull();
    expect(code?.innerHTML).toContain('&lt;script&gt;');
    component.toggleForceTextRendering();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('code')).toBeNull();
  });

  it('highlights a supported language from the Blob MIME type', async () => {
    await loadText('{"value":42}', 'application/json');
    fixture.componentRef.setInput('contentType', undefined);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('code')?.textContent).toBe('{"value":42}');
    expect(fixture.nativeElement.querySelector('code .hljs-number')?.textContent).toBe('42');
  });

  it('updates highlighting when contentType changes without rereading the blob', async () => {
    const pending = await loadText('{"value":42}');
    fixture.componentRef.setInput('contentType', 'application/json');
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('code .hljs-number')?.textContent).toBe('42');
    expect(pending.read).toHaveBeenCalledTimes(1);
  });

  it('updates manual language selection without rereading the blob', async () => {
    const pending = await loadText('{"value":42}', 'application/octet-stream');
    component.toggleForceTextRendering();
    component.selectLanguage('json');
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('.language-select-button')?.textContent).toContain('json');
    expect(fixture.nativeElement.querySelector('code .hljs-number')?.textContent).toBe('42');
    component.selectLanguage(undefined);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('code span')).toBeNull();
    expect(fixture.nativeElement.querySelector('code')?.textContent).toBe('{"value":42}');
    expect(pending.read).toHaveBeenCalledTimes(1);
  });

  it('falls back to escaped text when the selected language is unsupported', async () => {
    spyOn(console, 'error'); // highlight.js reports unsupported languages before throwing.
    await loadText('<script>alert("xss")</script>');
    component.selectLanguage('not-registered');
    await fixture.whenStable();
    const code = fixture.nativeElement.querySelector('code');
    expect(code?.textContent).toBe('<script>alert("xss")</script>');
    expect(code?.querySelector('script')).toBeNull();
    expect(code?.querySelector('span')).toBeNull();
  });

  it('does not insert executable markup when highlighting HTML', async () => {
    await loadText('<img src=x onerror="alert(1)"><script>alert(1)</script>', 'text/html');
    const code = fixture.nativeElement.querySelector('code');
    expect(code?.querySelector('img, script')).toBeNull();
    expect(code?.textContent).toBe('<img src=x onerror="alert(1)"><script>alert(1)</script>');
    expect(code?.querySelector('span')).not.toBeNull();
  });

  it('ignores an older Blob read resolving after the replacement', async () => {
    const old = pendingBlob();
    fixture.componentRef.setInput('blob', old.blob);
    await fixture.whenStable();
    await loadText('New content');
    old.resolve('Old content');
    await old.text;
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('code')?.textContent).toBe('New content');
  });

  it('ignores an older read rejection after the replacement', async () => {
    const log = spyOn(console, 'error');
    const old = pendingBlob();
    fixture.componentRef.setInput('blob', old.blob);
    await fixture.whenStable();
    await loadText('New content');
    old.reject(new Error('Old error'));
    await old.text.catch(() => undefined);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('code')?.textContent).toBe('New content');
    expect(log).not.toHaveBeenCalled();
  });

  it('ignores a pending read when the input is cleared', async () => {
    const pending = pendingBlob();
    fixture.componentRef.setInput('blob', pending.blob);
    await fixture.whenStable();
    fixture.componentRef.setInput('blob', undefined);
    await fixture.whenStable();
    pending.resolve('Old content');
    await pending.text;
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('code')).toBeNull();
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

  it('skips unchanged views during an application tick', async () => {
    await fixture.whenStable();
    const renderOctetStream = spyOn(component, 'isOctetStream').and.callThrough();
    TestBed.inject(ApplicationRef).tick();
    expect(renderOctetStream).not.toHaveBeenCalled();
  });
});

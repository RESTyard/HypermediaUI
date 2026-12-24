import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { ImagePreviewComponent } from './image-preview.component';

describe('ImagePreviewComponent', () => {
  let fixture: ComponentFixture<ImagePreviewComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ImagePreviewComponent],
      providers: [provideZonelessChangeDetection()]
    }).compileComponents();
    fixture = TestBed.createComponent(ImagePreviewComponent);
    fixture.autoDetectChanges();
    await fixture.whenStable();
  });

  it('does not render an image without a Blob', () => {
    expect(fixture.nativeElement.querySelector('img')).toBeNull();
  });

  it('renders the generated object URL when a Blob input arrives', async () => {
    const blob = new Blob(['image'], { type: 'image/png' });
    const createSpy = spyOn(URL, 'createObjectURL').and.returnValue('blob:test-image');
    fixture.componentRef.setInput('blob', blob);
    await fixture.whenStable();
    expect(createSpy).toHaveBeenCalledWith(blob);
    expect(fixture.nativeElement.querySelector('img').getAttribute('src')).toBe('blob:test-image');
  });

  it('revokes the active object URL when destroyed', async () => {
    spyOn(URL, 'createObjectURL').and.returnValue('blob:test-image');
    const revokeSpy = spyOn(URL, 'revokeObjectURL');
    fixture.componentRef.setInput('blob', new Blob(['image']));
    await fixture.whenStable();
    fixture.destroy();
    expect(revokeSpy).toHaveBeenCalledOnceWith('blob:test-image');
  });

  it('revokes replaced URLs and clears the preview when the input is removed', async () => {
    spyOn(URL, 'createObjectURL').and.returnValues('blob:first', 'blob:second');
    const revokeSpy = spyOn(URL, 'revokeObjectURL');
    fixture.componentRef.setInput('blob', new Blob(['first']));
    await fixture.whenStable();
    fixture.componentRef.setInput('blob', new Blob(['second']));
    await fixture.whenStable();
    expect(revokeSpy).toHaveBeenCalledWith('blob:first');
    expect(fixture.nativeElement.querySelector('img').getAttribute('src')).toBe('blob:second');
    fixture.componentRef.setInput('blob', undefined);
    await fixture.whenStable();
    expect(revokeSpy).toHaveBeenCalledWith('blob:second');
    expect(fixture.nativeElement.querySelector('img')).toBeNull();
  });
});

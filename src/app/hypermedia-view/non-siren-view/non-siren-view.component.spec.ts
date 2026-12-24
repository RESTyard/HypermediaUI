import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NonSirenViewComponent } from './non-siren-view.component';
import { provideHypermediaClientServiceMock } from '../../test/HypermediaClientServiceMock';
import { MatIconModule } from '@angular/material/icon';
import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-image-preview',
  template: '',
  standalone: false
})
class MockImagePreviewComponent {
  @Input() blob: any;
}

@Component({
  selector: 'app-text-preview',
  template: '',
  standalone: false
})
class MockTextPreviewComponent {
  @Input() blob: any;
}

@Component({
  selector: 'app-json-preview',
  template: '',
  standalone: false
})
class MockJsonPreviewComponent {
  @Input() blob: any;
}

describe('NonSirenViewComponent', () => {
  let component: NonSirenViewComponent;
  let fixture: ComponentFixture<NonSirenViewComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [
        NonSirenViewComponent,
        MockImagePreviewComponent,
        MockTextPreviewComponent,
        MockJsonPreviewComponent
      ],
      imports: [MatIconModule],
      providers: [
        provideHypermediaClientServiceMock()
      ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(NonSirenViewComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should display normalized mime type for vendor-specific siren+json', () => {
    fixture.componentRef.setInput('contentType', 'application/vnd.siren+json');
    fixture.detectChanges();
    expect(component.getDisplayMimeType()).toBe('application/json');

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.mime-type')?.textContent).toContain('application/json');
  });

  it('should display original mime type if no base type is found', () => {
    fixture.componentRef.setInput('contentType', 'application/pdf');
    fixture.detectChanges();
    expect(component.getDisplayMimeType()).toBe('application/pdf');

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.mime-type')?.textContent).toContain('application/pdf');
  });

  it('should identify image mime types', () => {
    fixture.componentRef.setInput('contentType', 'image/png');
    expect(component.getPreviewType()).toBe(component.PreviewType.Image);

    fixture.componentRef.setInput('contentType', 'application/pdf');
    expect(component.getPreviewType()).not.toBe(component.PreviewType.Image);
  });

  it('should identify text mime types', () => {
    fixture.componentRef.setInput('contentType', 'text/plain');
    expect(component.getPreviewType()).toBe(component.PreviewType.Text);

    fixture.componentRef.setInput('contentType', 'text/html');
    // text/html is in supportedMimeTypes of TextPreviewComponent
    expect(component.getPreviewType()).toBe(component.PreviewType.Text);
  });

  it('should identify json mime types', () => {
    fixture.componentRef.setInput('contentType', 'application/json');
    expect(component.getPreviewType()).toBe(component.PreviewType.Json);

    fixture.componentRef.setInput('contentType', 'application/vnd.custom+json');
    expect(component.getPreviewType()).toBe(component.PreviewType.Json);

    fixture.componentRef.setInput('contentType', 'text/plain');
    expect(component.getPreviewType()).not.toBe(component.PreviewType.Json);
  });
});

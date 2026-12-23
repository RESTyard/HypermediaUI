import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ClipboardModule } from 'ngx-clipboard';
import { NgxJsonViewerModule } from 'ngx-json-viewer';
import { ProblemDetailsError } from '../problem-details-error';
import { ProblemDetailsViewComponent } from './problem-details-view.component';

describe('ProblemDetailsViewComponent', () => {
  let fixture: ComponentFixture<ProblemDetailsViewComponent>;
  let element: HTMLElement;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [ProblemDetailsViewComponent],
      imports: [
        MatButtonModule,
        MatCardModule,
        MatDividerModule,
        MatIconModule,
        MatTooltipModule,
        ClipboardModule,
        NgxJsonViewerModule
      ]
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(ProblemDetailsViewComponent);
    element = fixture.nativeElement;
  });

  it('should not render an empty card without an error', () => {
    fixture.detectChanges();

    expect(element.querySelector('mat-card')).toBeNull();
  });

  it('should render the error title, type and status', () => {
    fixture.componentRef.setInput('problemDetailsError', new ProblemDetailsError({
      title: 'Request failed',
      type: 'https://example.com/problems/bad-request',
      status: 400
    }));
    fixture.detectChanges();

    expect(element.querySelector('mat-card-title')?.textContent?.trim()).toBe('Request failed');
    expect(element.querySelector('mat-card-subtitle')?.textContent?.trim())
      .toBe('https://example.com/problems/bad-request [Bad Request (400)]');
  });

  it('should show a fallback title for an empty title', () => {
    fixture.componentRef.setInput('problemDetailsError', new ProblemDetailsError());
    fixture.detectChanges();

    expect(element.querySelector('mat-card-title')?.textContent?.trim()).toBe('Error');
  });

  it('should hide absent details, instance and raw response', () => {
    fixture.componentRef.setInput('problemDetailsError', new ProblemDetailsError());
    fixture.detectChanges();

    expect(element.querySelectorAll('mat-card-content p').length).toBe(0);
    expect(element.querySelector('.raw-response-container')).toBeNull();
    expect(element.querySelector('ngx-json-viewer')).toBeNull();
  });

  it('should render provided details, instance and raw response', () => {
    fixture.componentRef.setInput('problemDetailsError', new ProblemDetailsError({
      detail: 'The request is invalid.',
      instance: '/requests/123',
      rawObject: { reason: 'Missing name' }
    }));
    fixture.detectChanges();

    const paragraphs = element.querySelectorAll('mat-card-content p');
    expect(paragraphs[0].textContent).toBe('The request is invalid.');
    expect(paragraphs[1].textContent).toBe('See: /requests/123');
    expect(element.querySelector('ngx-json-viewer')?.textContent).toContain('Missing name');
    expect(element.querySelector('.CopyToClipboardButton')).not.toBeNull();
  });

  it('should remove and restore the card as the error input changes', () => {
    fixture.componentRef.setInput('problemDetailsError', new ProblemDetailsError({ title: 'First error' }));
    fixture.detectChanges();
    expect(element.querySelector('mat-card-title')?.textContent?.trim()).toBe('First error');

    fixture.componentRef.setInput('problemDetailsError', undefined);
    fixture.detectChanges();
    expect(element.querySelector('mat-card')).toBeNull();

    fixture.componentRef.setInput('problemDetailsError', new ProblemDetailsError({ title: 'Next error' }));
    fixture.detectChanges();
    expect(element.querySelector('mat-card-title')?.textContent?.trim()).toBe('Next error');
  });
});

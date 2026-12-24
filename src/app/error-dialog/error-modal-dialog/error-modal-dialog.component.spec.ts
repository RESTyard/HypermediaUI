import { ApplicationRef, Component, Directive, DoCheck, ViewContainerRef, inject, provideZoneChangeDetection, provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDividerModule } from '@angular/material/divider';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ClipboardModule } from 'ngx-clipboard';
import { NgxJsonViewerModule } from 'ngx-json-viewer';
import { ErrorModalDialogComponent } from './error-modal-dialog.component';
import { ProblemDetailsViewComponent } from '../problem-details-view/problem-details-view.component';
import { ProblemDetailsError } from '../problem-details-error';
import { ErrorDialogPresenter } from '../error-dialog-presenter.service';
import { ErrorDialogContainerProvider } from '../application-root.provider';
import { GlobalNavigationEvents } from '../../global-navigation.events';
import { AuthService } from '../../hypermedia-view/auth.service';
import { importStore } from '../../store/store-module';

@Component({ template: '' })
class ErrorModalTestHost {
  readonly container = inject(ViewContainerRef);
}

@Directive({ selector: 'mat-card' })
class ModalViewCheckProbe implements DoCheck {
  checks = 0;
  ngDoCheck() { this.checks++; }
}

async function configureTests(zoneless = true) {
  await TestBed.configureTestingModule({
    declarations: [ErrorModalDialogComponent, ProblemDetailsViewComponent],
    imports: [ErrorModalTestHost, ModalViewCheckProbe, MatCardModule, MatButtonModule, MatIconModule,
      MatDividerModule, MatTooltipModule, ClipboardModule, NgxJsonViewerModule, importStore()],
    providers: [ErrorDialogPresenter, ErrorDialogContainerProvider, GlobalNavigationEvents,
      { provide: AuthService, useValue: { redirectToLogoutIfSessionSupported: async () => false } },
      zoneless ? provideZonelessChangeDetection() : provideZoneChangeDetection()]
  }).compileComponents();
}

describe('ErrorModalDialogComponent', () => {
  let fixture: ComponentFixture<ErrorModalDialogComponent>;

  beforeEach(async () => {
    await configureTests();
    fixture = TestBed.createComponent(ErrorModalDialogComponent);
    fixture.autoDetectChanges();
    await fixture.whenStable();
  });

  it('renders the existing default error and all navigation buttons', () => {
    expect(fixture.nativeElement.querySelector('mat-card-title').textContent).toBe('Error');
    expect(fixture.nativeElement.querySelector('mat-card-content').textContent).toBe('Critical Error raiseed');
    expect(fixture.nativeElement.querySelectorAll('button').length).toBe(4);
    expect(fixture.nativeElement.querySelector('app-problem-details-view')).toBeNull();
  });

  it('renders updated title, message and button color inputs under zoneless detection', async () => {
    fixture.componentRef.setInput('title', 'Connection failed');
    fixture.componentRef.setInput('message', 'Please try again.');
    fixture.componentRef.setInput('color', 'primary');
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('mat-card-title').textContent).toBe('Connection failed');
    expect(fixture.nativeElement.querySelector('mat-card-content').textContent).toBe('Please try again.');
    expect(fixture.debugElement.queryAll(By.css('#buttonRow button')).every(button => button.componentInstance.color === 'primary')).toBeTrue();
  });

  it('switches to the real problem-details view and back to the simple error', async () => {
    fixture.componentRef.setInput('problemDetailsError', new ProblemDetailsError({
      title: 'Not found', detail: 'The item does not exist.', status: 404, rawObject: { resource: 'missing' }
    }));
    await fixture.whenStable();
    const details = fixture.nativeElement.querySelector('app-problem-details-view');
    expect(details?.textContent).toContain('Not found');
    expect(details?.textContent).toContain('The item does not exist.');
    expect(details?.querySelector('ngx-json-viewer')?.textContent).toContain('missing');
    fixture.componentRef.setInput('problemDetailsError', null);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('app-problem-details-view')).toBeNull();
    expect(fixture.nativeElement.querySelector('mat-card-title').textContent).toBe('Error');
  });

  it('renders title and message markup as escaped text', async () => {
    fixture.componentRef.setInput('title', '<script>title</script>');
    fixture.componentRef.setInput('message', '<img src=x onerror="alert(1)">');
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('mat-card-title').textContent).toBe('<script>title</script>');
    expect(fixture.nativeElement.querySelector('mat-card-content').textContent).toBe('<img src=x onerror="alert(1)">');
    expect(fixture.nativeElement.querySelector('script, img')).toBeNull();
  });

  for (const [index, output] of [[1, 'navigateBack'], [2, 'gotoEntryPoint'], [3, 'exitApi']] as const) {
    it(`emits ${output} when the corresponding button is clicked`, () => {
      let emissions = 0;
      const subscription = fixture.componentInstance[output].subscribe(() => emissions++);
      fixture.nativeElement.querySelectorAll('button')[index].click();
      expect(emissions).toBe(1);
      subscription.unsubscribe();
    });
  }
});

describe('ErrorModalDialogComponent change detection', () => {
  it('skips unchanged modal views during a zone-based global application tick', async () => {
    await configureTests(false);
    const fixture = TestBed.createComponent(ErrorModalDialogComponent);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    const probe = fixture.debugElement.query(By.directive(ModalViewCheckProbe)).injector.get(ModalViewCheckProbe);
    expect(probe.checks).toBeGreaterThan(0);
    probe.checks = 0;
    const appRef = TestBed.inject(ApplicationRef);
    appRef.attachView(fixture.componentRef.hostView);
    appRef.tick();
    expect(probe.checks).toBe(0);
  });
});

describe('ErrorDialogPresenter with ErrorModalDialogComponent', () => {
  let fixture: ComponentFixture<ErrorModalTestHost>;
  let presenter: ErrorDialogPresenter;

  beforeEach(async () => {
    await configureTests();
    fixture = TestBed.createComponent(ErrorModalTestHost);
    fixture.autoDetectChanges();
    TestBed.inject(ErrorDialogContainerProvider).pushContainer(fixture.componentInstance.container);
    presenter = TestBed.inject(ErrorDialogPresenter);
    await fixture.whenStable();
  });

  afterEach(() => {
    if (presenter.modal && !presenter.modal.hostView.destroyed) presenter.modal.destroy();
  });

  it('opens a real dynamic error dialog with title, message and color', async () => {
    presenter.open('Connection failed', 'Please try again.', 'accent');
    await fixture.whenStable();
    const element = presenter.modal.location.nativeElement;
    expect(element.isConnected).toBeTrue();
    expect(element.querySelector('mat-card-title').textContent).toBe('Connection failed');
    expect(element.querySelector('mat-card-content').textContent).toBe('Please try again.');
    expect(element.querySelector('#buttonRow button').classList.contains('mat-accent')).toBeTrue();
  });

  it('opens a dynamic problem-details dialog with the real details view', async () => {
    presenter.openProblemDetails(new ProblemDetailsError({ title: 'Access denied', detail: 'Sign in again.', status: 403 }));
    await fixture.whenStable();
    const details = presenter.modal.location.nativeElement.querySelector('app-problem-details-view');
    expect(details?.textContent).toContain('Access denied');
    expect(details?.textContent).toContain('Sign in again.');
  });

  for (const [index, event] of [[1, 'onGotoPreviousStep'], [2, 'onGotoEntryPoint'], [3, 'onExitApi']] as const) {
    it(`destroys the modal and publishes ${event} when its button is clicked`, async () => {
      let emissions = 0;
      const subscription = TestBed.inject(GlobalNavigationEvents)[event].subscribe(() => emissions++);
      presenter.open('Error', 'Something went wrong.');
      await fixture.whenStable();
      presenter.modal.location.nativeElement.querySelectorAll('button')[index].click();
      await fixture.whenStable();
      expect(presenter.modal.hostView.destroyed).toBeTrue();
      expect(emissions).toBe(1);
      subscription.unsubscribe();
    });
  }
});

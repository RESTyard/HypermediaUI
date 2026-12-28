import { Component, ErrorHandler, inject, NgZone, provideZonelessChangeDetection, ViewContainerRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ErrorDialogModule } from './error-dialog.module';
import { ErrorDialogContainerProvider } from './application-root.provider';
import { ErrorDialogPresenter } from './error-dialog-presenter.service';
import { ProblemDetailsErrorService } from './problem-details-error.service';
import { ProblemDetailsError } from './problem-details-error';
import { GlobalNavigationEvents } from '../global-navigation.events';
import { AuthService } from '../hypermedia-view/auth.service';
import { importStore } from '../store/store-module';

@Component({ template: '' })
class ErrorServiceTestHost {
  readonly container = inject(ViewContainerRef);
}

describe('Error services under zoneless change detection', () => {
  let fixture: ComponentFixture<ErrorServiceTestHost>;
  let presenter: ErrorDialogPresenter;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ErrorServiceTestHost, ErrorDialogModule, importStore()],
      providers: [provideZonelessChangeDetection(), ProblemDetailsErrorService, GlobalNavigationEvents,
        { provide: AuthService, useValue: { redirectToLogoutIfSessionSupported: async () => false } }]
    }).compileComponents();
    fixture = TestBed.createComponent(ErrorServiceTestHost);
    fixture.autoDetectChanges();
    TestBed.inject(ErrorDialogContainerProvider).pushContainer(fixture.componentInstance.container);
    presenter = TestBed.inject(ErrorDialogPresenter);
    await fixture.whenStable();
  });

  afterEach(() => {
    if (presenter.modal && !presenter.modal.hostView.destroyed) presenter.modal.destroy();
  });

  for (const kind of ['global', 'problem-details', 'simple'] as const) {
    it(`renders a ${kind} error without relying on NgZone.run`, async () => {
      spyOn(console, 'error');
      const run = spyOn(TestBed.inject(NgZone), 'run').and.throwError('Zone re-entry is not a notification');
      expect(() => {
        if (kind === 'global') TestBed.inject(ErrorHandler).handleError(new Error('Global failure'));
        else if (kind === 'problem-details') TestBed.inject(ProblemDetailsErrorService).showProblemDetailsDialog(
          new ProblemDetailsError({ title: 'Problem failure', detail: 'Please retry', status: 500 }));
        else TestBed.inject(ProblemDetailsErrorService).showErrorDialog('Request failed', 'Simple failure');
      }).not.toThrow();
      run.and.callThrough();
      await fixture.whenStable();
      expect(presenter.modal?.location.nativeElement.textContent).toContain(
        kind === 'global' ? 'Global failure' : kind === 'problem-details' ? 'Problem failure' : 'Simple failure');
    });
  }
});

import { ApplicationRef, Component, provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { OverlayContainer } from '@angular/cdk/overlay';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { firstValueFrom } from 'rxjs';
import { ConfirmationDialogComponent, ConfirmationDialogData, doWithConfirmation } from './confirmation-dialog.component';

@Component({ template: '' })
class ConfirmationDialogTestHost {}

describe('ConfirmationDialogComponent', () => {
  let fixture: ComponentFixture<ConfirmationDialogTestHost>;
  let dialog: MatDialog;
  let overlay: HTMLElement;

  const configs: HypermediaUI.IActionClassConfiguration[] = [
    { actionClass: 'Destructive', title: 'Confirm deletion', message: 'Delete this item?', icon: 'warning' },
    { actionClass: 'LongRunning', title: 'Confirm duration', message: 'This may take a while.', icon: 'timer' }
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ConfirmationDialogComponent],
      imports: [ConfirmationDialogTestHost, MatDialogModule, MatButtonModule, NoopAnimationsModule],
      providers: [provideZonelessChangeDetection()]
    }).compileComponents();
    fixture = TestBed.createComponent(ConfirmationDialogTestHost);
    fixture.autoDetectChanges();
    dialog = TestBed.inject(MatDialog);
    overlay = TestBed.inject(OverlayContainer).getContainerElement();
    await fixture.whenStable();
  });

  afterEach(async () => {
    dialog.closeAll();
    await fixture.whenStable();
  });

  async function open(data: ConfirmationDialogData): Promise<MatDialogRef<ConfirmationDialogComponent, boolean>> {
    const ref = dialog.open<ConfirmationDialogComponent, ConfirmationDialogData, boolean>(ConfirmationDialogComponent, { data });
    await fixture.whenStable();
    return ref;
  }

  function clickButton(label: string) {
    const button = Array.from(overlay.querySelectorAll('button')).find(button => button.textContent?.trim() === label);
    expect(button).toBeDefined();
    button!.click();
  }

  it('renders the injected title and message in a real zoneless dialog', async () => {
    await open({ title: 'Confirm deletion', message: 'Delete this item?' });
    expect(overlay.querySelector('h2')?.textContent).toBe('Confirm deletion');
    expect(overlay.querySelector('p')?.textContent).toBe('Delete this item?');
    expect(overlay.querySelector('[role="dialog"]')).not.toBeNull();
  });

  it('closes with false when Cancel is clicked', async () => {
    const ref = await open({ title: 'Confirm', message: 'Continue?' });
    const result = firstValueFrom(ref.afterClosed());
    clickButton('Cancel');
    expect(await result).toBeFalse();
    await fixture.whenStable();
    expect(overlay.querySelector('app-confirmation-dialog')).toBeNull();
  });

  it('closes with true when Continue is clicked', async () => {
    const ref = await open({ title: 'Confirm', message: 'Continue?' });
    const result = firstValueFrom(ref.afterClosed());
    clickButton('Continue');
    expect(await result).toBeTrue();
    await fixture.whenStable();
    expect(overlay.querySelector('app-confirmation-dialog')).toBeNull();
  });

  it('renders injected markup as text, not HTML', async () => {
    await open({ title: '<script>title</script>', message: '<img src=x onerror="alert(1)">' });
    expect(overlay.querySelector('h2')?.textContent).toBe('<script>title</script>');
    expect(overlay.querySelector('p')?.textContent).toBe('<img src=x onerror="alert(1)">');
    expect(overlay.querySelector('app-confirmation-dialog script, app-confirmation-dialog img')).toBeNull();
  });

  it('skips unchanged dialog views during an application tick', async () => {
    const readTitle = jasmine.createSpy('readTitle').and.returnValue('Confirm');
    const data: ConfirmationDialogData = { get title() { return readTitle(); }, message: 'Continue?' };
    await open(data);
    readTitle.calls.reset();
    TestBed.inject(ApplicationRef).tick();
    expect(readTitle).not.toHaveBeenCalled();
  });

  it('executes immediately when no confirmation configuration exists', () => {
    let executions = 0;
    doWithConfirmation([], dialog, () => executions++);
    expect(executions).toBe(1);
    expect(dialog.openDialogs.length).toBe(0);
  });

  it('executes only after every configured dialog is confirmed in order', async () => {
    let executions = 0;
    doWithConfirmation(configs, dialog, () => executions++);
    await fixture.whenStable();
    expect(overlay.querySelector('h2')?.textContent).toBe('Confirm deletion');
    expect(executions).toBe(0);
    clickButton('Continue');
    await fixture.whenStable();
    expect(overlay.querySelector('h2')?.textContent).toBe('Confirm duration');
    expect(overlay.querySelector('p')?.textContent).toBe('This may take a while.');
    expect(executions).toBe(0);
    clickButton('Continue');
    await fixture.whenStable();
    expect(executions).toBe(1);
    expect(dialog.openDialogs.length).toBe(0);
    expect(configs.length).toBe(2);
  });

  it('stops the confirmation chain when Cancel is clicked', async () => {
    let executions = 0;
    doWithConfirmation(configs, dialog, () => executions++);
    await fixture.whenStable();
    clickButton('Cancel');
    await fixture.whenStable();
    expect(executions).toBe(0);
    expect(dialog.openDialogs.length).toBe(0);
  });

  it('does not execute the action when the dialog is dismissed without a result', async () => {
    let executions = 0;
    doWithConfirmation(configs, dialog, () => executions++);
    await fixture.whenStable();
    dialog.openDialogs[0].close();
    await fixture.whenStable();
    expect(executions).toBe(0);
    expect(dialog.openDialogs.length).toBe(0);
  });
});

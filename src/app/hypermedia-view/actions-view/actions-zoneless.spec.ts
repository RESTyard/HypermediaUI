import { ErrorHandler, Type, provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { MatExpansionPanel } from '@angular/material/expansion';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { Subject } from 'rxjs';
import { FormGroup, ValidationErrors } from '@angular/forms';
import { HypermediaViewModule } from '../hypermedia-view.module';
import { importStore } from '../../store/store-module';
import { provideHypermediaClientServiceMock } from '../../test/HypermediaClientServiceMock';
import { SettingsService } from '../../settings/services/settings.service';
import { ActionResults, HypermediaClientService } from '../hypermedia-client.service';
import { HypermediaAction } from '../siren-parser/hypermedia-action';
import { ProblemDetailsError } from '../../error-dialog/problem-details-error';
import { ParameterlessActionViewComponent } from './parameterless-action-view/parameterless-action-view.component';
import { ParameterActionComponent } from './parameter-action/parameter-action.component';
import { FileUploadActionComponent } from './file-upload-action/file-upload-action.component';

type ActionComponent = ParameterlessActionViewComponent | ParameterActionComponent | FileUploadActionComponent;

describe('Action components under zoneless change detection', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HypermediaViewModule, importStore(), NoopAnimationsModule],
      providers: [provideZonelessChangeDetection(), provideHypermediaClientServiceMock(),
        { provide: ErrorHandler, useClass: ErrorHandler },
        { provide: SettingsService, useValue: {} }]
    }).compileComponents();
  });

  async function create<T extends ActionComponent>(type: Type<T>, action: HypermediaAction): Promise<ComponentFixture<T>> {
    const fixture = TestBed.createComponent(type);
    fixture.componentRef.setInput('action', action);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    const panel = fixture.debugElement.query(By.directive(MatExpansionPanel));
    if (panel) {
      panel.componentInstance.open();
      await fixture.whenStable();
    }
    return fixture;
  }

  for (const type of [ParameterlessActionViewComponent, ParameterActionComponent, FileUploadActionComponent] as Type<ActionComponent>[]) {
    it(`${type.name} preserves an explicitly empty result location`, async () => {
      const fixture = await create(type, new HypermediaAction());
      spyOn(TestBed.inject(HypermediaClientService), 'executeAction').and.callFake((_action, callback) => {
        callback(ActionResults.ok, '', '', null);
      });
      const component = fixture.componentInstance;
      if (component instanceof ParameterlessActionViewComponent) component.executeAction();
      else if (component instanceof ParameterActionComponent) component.onActionSubmitted();
      else {
        component.onSelect(new File(['file'], 'test.txt'));
        component.onSubmit();
      }
      await fixture.whenStable();
      expect(fixture.nativeElement.querySelector('.result-link-button')).not.toBeNull();
    });

    it(`${type.name} renders an asynchronous result without a manual tick`, async () => {
      const fixture = await create(type, new HypermediaAction());
      let complete!: Parameters<HypermediaClientService['executeAction']>[1];
      spyOn(TestBed.inject(HypermediaClientService), 'executeAction').and.callFake((_action, callback) => { complete = callback; });
      const component = fixture.componentInstance;
      if (component instanceof ParameterlessActionViewComponent) component.executeAction();
      else if (component instanceof ParameterActionComponent) component.onActionSubmitted();
      else {
        component.onSelect(new File(['file'], 'test.txt'));
        component.onSubmit();
      }
      await fixture.whenStable();
      complete(ActionResults.ok, 'https://example.com/result', '', null);
      await fixture.whenStable();
      expect(fixture.nativeElement.querySelector('.result-icon.success')).not.toBeNull();
      expect(fixture.nativeElement.querySelector('.result-link-button')?.textContent).toContain('View Result');
    });
  }

  for (const type of [ParameterActionComponent, FileUploadActionComponent] as Type<ParameterActionComponent | FileUploadActionComponent>[]) {
    for (const errors of [null, { serverRejected: true }] as const) {
      it(`${type.name} reflects async validation PENDING and ${errors ? 'INVALID' : 'VALID'} without a manual tick`, async () => {
        const schema = new Subject<object>();
        const action = new HypermediaAction();
        action.waheActionParameterJsonSchema = schema;
        const fixture = await create(type, action);
        if (fixture.componentInstance instanceof FileUploadActionComponent) {
          fixture.componentInstance.onSelect(new File(['file'], 'test.txt'));
        }
        schema.next({ type: 'object', properties: { Text: { type: 'string' } }, required: ['Text'] });
        await fixture.whenStable();
        const form: FormGroup = fixture.componentInstance.form;
        const result = new Subject<ValidationErrors | null>();
        form.get('Text')!.setAsyncValidators(() => result);
        form.get('Text')!.setValue('Validate remotely');
        await fixture.whenStable();
        expect(form.status).toBe('PENDING');
        expect(fixture.nativeElement.querySelector('.submit-button').disabled).toBeTrue();
        result.next(errors);
        result.complete();
        await fixture.whenStable();
        expect(form.status).toBe(errors ? 'INVALID' : 'VALID');
        expect(fixture.nativeElement.querySelector('.submit-button').disabled).toBe(!!errors);
      });
    }

    it(`${type.name} preserves nullable boolean cycling and external resets with real Formly controls`, async () => {
      const schema = new Subject<object>();
      const action = new HypermediaAction();
      action.waheActionParameterJsonSchema = schema;
      const fixture = await create(type, action);
      schema.next({ type: 'object', properties: { Flag: { type: ['boolean', 'null'] } } });
      await fixture.whenStable();
      const form: FormGroup = fixture.componentInstance.form;
      const checkbox: HTMLInputElement = fixture.nativeElement.querySelector('mat-checkbox input');
      expect(checkbox.indeterminate).toBeTrue();
      for (const value of [true, false, null]) {
        checkbox.click();
        await fixture.whenStable();
        expect(form.get('Flag')!.value).toBe(value);
        expect(checkbox.indeterminate).toBe(value === null);
      }
      form.get('Flag')!.setValue(true);
      await fixture.whenStable();
      expect(checkbox.checked).toBeTrue();
      expect(checkbox.indeterminate).toBeFalse();
      form.get('Flag')!.reset(null);
      await fixture.whenStable();
      expect(checkbox.indeterminate).toBeTrue();
    });

    it(`${type.name} toggles a non-nullable boolean with the real Formly checkbox`, async () => {
      const schema = new Subject<object>();
      const action = new HypermediaAction();
      action.waheActionParameterJsonSchema = schema;
      const fixture = await create(type, action);
      schema.next({ type: 'object', properties: { Flag: { type: 'boolean' } } });
      await fixture.whenStable();
      const form: FormGroup = fixture.componentInstance.form;
      const checkbox: HTMLInputElement = fixture.nativeElement.querySelector('mat-checkbox input');
      checkbox.click();
      await fixture.whenStable();
      expect(form.get('Flag')!.value).toBeTrue();
      expect(checkbox.checked).toBeTrue();
      expect(form.dirty).toBeTrue();
      checkbox.click();
      await fixture.whenStable();
      expect(form.get('Flag')!.value).toBeFalse();
      expect(checkbox.checked).toBeFalse();
    });

    it(`${type.name} removes real array rows under zoneless detection`, async () => {
      const execute = spyOn(TestBed.inject(HypermediaClientService), 'executeAction').and.stub();
      const schema = new Subject<object>();
      const action = new HypermediaAction();
      action.waheActionParameterJsonSchema = schema;
      action.defaultValues = { Tags: ['Initial tag'] };
      const fixture = await create(type, action);
      schema.next({ type: 'object', properties: { Tags: { type: 'array', items: { type: 'string' } } } });
      await fixture.whenStable();
      expect(fixture.nativeElement.querySelector('formly-form input')?.value).toBe('Initial tag');
      fixture.nativeElement.querySelector('.delete-button').click();
      await fixture.whenStable();
      const form: FormGroup = fixture.componentInstance.form;
      expect(form.getRawValue()).toEqual({ Tags: [] });
      expect(fixture.nativeElement.querySelector('formly-form input')).toBeNull();
      expect(fixture.nativeElement.querySelector('formly-array-type .state')?.textContent).toContain('empty');
      expect(execute).not.toHaveBeenCalled();
    });

    it(`${type.name} updates submit availability on programmatic form validity changes`, async () => {
      const schema = new Subject<object>();
      const action = new HypermediaAction();
      action.waheActionParameterJsonSchema = schema;
      const fixture = await create(type, action);
      if (fixture.componentInstance instanceof FileUploadActionComponent) {
        fixture.componentInstance.onSelect(new File(['file'], 'test.txt'));
      }
      schema.next({ type: 'object', properties: { Text: { type: 'string' } }, required: ['Text'] });
      await fixture.whenStable();
      expect(fixture.nativeElement.querySelector('.submit-button').disabled).toBeTrue();
      const form: FormGroup = fixture.componentInstance.form;
      form.get('Text')!.setValue('Valid text');
      await fixture.whenStable();
      expect(fixture.nativeElement.querySelector('.submit-button').disabled).toBeFalse();
      form.get('Text')!.setValue('');
      await fixture.whenStable();
      expect(fixture.nativeElement.querySelector('.submit-button').disabled).toBeTrue();
    });

    it(`${type.name} displays a delayed schema and default model without a manual tick`, async () => {
      const schema = new Subject<object>();
      const action = new HypermediaAction();
      action.waheActionParameterJsonSchema = schema;
      action.defaultValues = { Text: 'Delayed default' };
      const fixture = await create(type, action);
      schema.next({ type: 'object', properties: { Text: { type: 'string' } }, required: ['Text'] });
      await fixture.whenStable();
      expect(fixture.nativeElement.querySelector('formly-form input')?.value).toBe('Delayed default');
    });

    it(`${type.name} unsubscribes a replaced schema and the current schema on destruction`, async () => {
      const oldSchema = new Subject<object>();
      const newSchema = new Subject<object>();
      const oldAction = new HypermediaAction();
      oldAction.waheActionParameterJsonSchema = oldSchema;
      const fixture = await create(type, oldAction);
      expect(oldSchema.observed).toBeTrue();
      const newAction = new HypermediaAction();
      newAction.waheActionParameterJsonSchema = newSchema;
      fixture.componentRef.setInput('action', newAction);
      await fixture.whenStable();
      expect(oldSchema.observed).toBeFalse();
      expect(newSchema.observed).toBeTrue();
      fixture.destroy();
      expect(newSchema.observed).toBeFalse();
    });
  }
});

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClientTesting } from '@angular/common/http/testing'

import { FileUploadActionComponent } from './file-upload-action.component';
import { ProblemDetailsViewComponent } from 'src/app/error-dialog/problem-details-view/problem-details-view.component';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { provideHypermediaClientServiceMock } from 'src/app/test/HypermediaClientServiceMock';
import { MatExpansionModule, MatExpansionPanel } from '@angular/material/expansion';
import { MatIcon } from '@angular/material/icon';
import { HypermediaAction } from '../../siren-parser/hypermedia-action';
import { MatTooltip } from '@angular/material/tooltip';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AppConfigService } from 'src/app.config.service';
import {importStore} from "../../../store/store-module";
import { DropzoneComponent, FileInputDirective } from '@ngx-dropzone/cdk';
import { ReactiveFormsModule } from '@angular/forms';
import { FormlyModule } from '@ngx-formly/core';
import { FormlyMaterialModule } from '@ngx-formly/material';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { By } from '@angular/platform-browser';
import { of, Subject } from 'rxjs';
import { FileSizePipe } from 'src/app/common/pipes/file-size.pipe';
import { ObjectTypeComponent } from '../parameter-action/formly-types/object-type';
import { ArrayTypeComponent } from '../parameter-action/formly-types/array-type';
import { MatCardModule } from '@angular/material/card';
import { allowEmptyArrayExtension } from '../../formly-extensions';
import { BooleanTypeComponent } from '../parameter-action/formly-types/boolean-type';
import { MatCheckboxModule } from '@angular/material/checkbox';

describe('FileUploadActionComponent', () => {
  let component: FileUploadActionComponent;
  let fixture: ComponentFixture<FileUploadActionComponent>;
  const requiredTextSchema = {
    type: 'object',
    properties: {Text: {type: 'string'}},
    required: ['Text'],
  };

  function openPanel() {
    fixture.detectChanges();
    fixture.debugElement.query(By.directive(MatExpansionPanel)).componentInstance.open();
    fixture.detectChanges();
    fixture.checkNoChanges();
  }

  function tooltip(): MatTooltip {
    return fixture.debugElement.query(By.css('.button-row span')).injector.get(MatTooltip);
  }

  function uploadButton(): HTMLButtonElement {
    return fixture.nativeElement.querySelector('.submit-button');
  }

  function enterText(value: string) {
    const input: HTMLInputElement = fixture.nativeElement.querySelector('formly-form input');
    input.value = value;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    fixture.checkNoChanges();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [
        FileUploadActionComponent,
        ProblemDetailsViewComponent,
        FileSizePipe,
        ObjectTypeComponent,
        ArrayTypeComponent,
        BooleanTypeComponent,
      ],
      imports: [
        importStore(),
        MatExpansionModule,
        MatIcon,
        MatTooltip,
        MatButtonModule,
        DropzoneComponent,
        FileInputDirective,
        ReactiveFormsModule,
        FormlyModule.forRoot({
          types: [
            {name: 'object', component: ObjectTypeComponent},
            {name: 'array', component: ArrayTypeComponent},
            {name: 'boolean', component: BooleanTypeComponent, wrappers: ['form-field']},
          ],
          extensions: [{name: 'fix-allow-empty-arrays', extension: allowEmptyArrayExtension}],
          validationMessages: [{name: 'required', message: 'This field is required'}],
        }),
        FormlyMaterialModule,
        NoopAnimationsModule,
        MatMenuModule,
        MatProgressSpinnerModule,
        MatCardModule,
        MatCheckboxModule,
      ],
      providers: [
        provideHttpClient(withXhr()),
        provideHttpClientTesting(),
        provideHypermediaClientServiceMock(),
        { provide: MatDialog, useValue: {} },
        { provide: MatSnackBar, useValue: { open: () => {} } },
        { provide: AppConfigService, useValue: { actionPopupWarningConfigurations: [] } },
      ],
    })
    .compileComponents();

    fixture = TestBed.createComponent(FileUploadActionComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('action', new HypermediaAction());
  });

  it('should create', () => {
    fixture.detectChanges();
    expect(component).toBeTruthy();
  });

  it('opens an upload action with a required parameter without changing checked bindings', () => {
    component.action().waheActionParameterJsonSchema = of(requiredTextSchema);
    openPanel();

    expect(component.form.get('Text')?.hasError('required')).toBeTrue();
    expect(tooltip().message).toBe('Please select a file. Please fix: Text (required)');
    expect(uploadButton().disabled).toBeTrue();
  });

  it('initializes a boolean flag before checking the required-parameter tooltip', () => {
    component.action().waheActionParameterJsonSchema = of({
      type: 'object',
      properties: {Text: {type: 'string'}, Flag: {type: 'boolean'}},
      required: ['Text', 'Flag'],
    });
    openPanel();

    expect(component.form.getRawValue()).toEqual(jasmine.objectContaining({Flag: false}));
    expect(tooltip().message).toBe('Please select a file. Please fix: Text (required)');
    expect(uploadButton().disabled).toBeTrue();
    expect(fixture.nativeElement.querySelector('mat-checkbox input').checked).toBeFalse();
  });

  [true, false].forEach(value => {
    it(`preserves an explicit boolean default of ${value} when opening the panel`, () => {
      component.action().waheActionParameterJsonSchema = of({
        type: 'object', properties: {Flag: {type: 'boolean'}}, required: ['Flag'],
      });
      component.action().defaultValues = {Flag: value};
      openPanel();

      expect(component.form.getRawValue()).toEqual({Flag: value});
      expect(fixture.nativeElement.querySelector('mat-checkbox input').checked).toBe(value);
      expect(tooltip().message).toBe('Please select a file.');
    });
  });

  it('initializes nullable boolean values as indeterminate and cycles through all three states', () => {
    component.action().waheActionParameterJsonSchema = of({
      type: 'object', properties: {Flag: {type: ['boolean', 'null']}},
    });
    openPanel();

    const checkbox: HTMLInputElement = fixture.nativeElement.querySelector('mat-checkbox input');
    expect(component.form.getRawValue()).toEqual({Flag: null});
    expect(checkbox.indeterminate).toBeTrue();

    for (const value of [true, false, null]) {
      checkbox.click();
      fixture.detectChanges();
      fixture.checkNoChanges();
      expect(component.form.getRawValue()).toEqual({Flag: value});
      if (value !== null) {
        expect(checkbox.checked).toBe(value);
      }
      expect(checkbox.indeterminate).toBe(value === null);
    }
  });

  it('initializes a required parameter when its schema arrives after the panel opens', () => {
    const schema = new Subject<object>();
    component.action().waheActionParameterJsonSchema = schema;
    openPanel();
    expect(tooltip().message).toBe('Please select a file.');

    schema.next(requiredTextSchema);
    fixture.detectChanges();
    fixture.checkNoChanges();

    expect(component.form.get('Text')?.hasError('required')).toBeTrue();
    expect(tooltip().message).toBe('Please select a file. Please fix: Text (required)');
    expect(uploadButton().disabled).toBeTrue();
  });

  it('renders delayed default parameters when the initially closed panel is opened', () => {
    const schema = new Subject<object>();
    component.action().waheActionParameterJsonSchema = schema;
    component.action().defaultValues = {Text: 'Delayed default'};
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('formly-form input')).toBeNull();

    schema.next(requiredTextSchema);
    fixture.detectChanges();
    openPanel();

    expect(fixture.nativeElement.querySelector('formly-form input').value).toBe('Delayed default');
    expect(component.form.valid).toBeTrue();
    expect(tooltip().message).toBe('Please select a file.');
  });

  it('preserves default parameters when the prepared form is rendered', () => {
    component.action().waheActionParameterJsonSchema = of(requiredTextSchema);
    component.action().defaultValues = {Text: 'Beschreibung'};
    openPanel();

    expect(fixture.nativeElement.querySelector('formly-form input').value).toBe('Beschreibung');
    expect(component.form.getRawValue()).toEqual({Text: 'Beschreibung'});
    expect(tooltip().message).toBe('Please select a file.');
    expect(uploadButton().disabled).toBeTrue();

    component.onSelect(new File(['image'], 'photo.png', {type: 'image/png'}));
    fixture.detectChanges();
    fixture.checkNoChanges();

    expect(uploadButton().disabled).toBeFalse();
    expect(tooltip().disabled).toBeTrue();
  });

  it('updates upload availability and hints as required text and files change', () => {
    component.action().waheActionParameterJsonSchema = of(requiredTextSchema);
    openPanel();
    const file = new File(['image'], 'photo.png', {type: 'image/png'});
    component.onSelect(file);
    fixture.detectChanges();

    expect(uploadButton().disabled).toBeTrue();
    expect(tooltip().message).toBe('Please fix: Text (required)');

    enterText('Beschreibung');
    expect(uploadButton().disabled).toBeFalse();
    expect(tooltip().disabled).toBeTrue();

    enterText('');
    expect(uploadButton().disabled).toBeTrue();
    expect(tooltip().disabled).toBeFalse();
    expect(tooltip().message).toBe('Please fix: Text (required)');

    enterText('Neue Beschreibung');
    expect(uploadButton().disabled).toBeFalse();
    const removeButton: HTMLButtonElement = fixture.nativeElement.querySelector('button[aria-label="Remove photo.png"]');
    removeButton.click();
    fixture.detectChanges();
    fixture.checkNoChanges();

    expect(uploadButton().disabled).toBeTrue();
    expect(tooltip().message).toBe('Please select a file.');
  });

  it('allows uploading a selected file without a parameter schema', () => {
    openPanel();
    expect(uploadButton().disabled).toBeTrue();
    expect(tooltip().message).toBe('Please select a file.');

    component.onSelect(new File(['image'], 'photo.png', {type: 'image/png'}));
    fixture.detectChanges();
    fixture.checkNoChanges();

    expect(uploadButton().disabled).toBeFalse();
    expect(tooltip().disabled).toBeTrue();
    expect(Object.keys(component.form.controls)).toEqual([]);
  });

  [false, true].forEach(nested => {
    it(`initializes a required ${nested ? 'nested ' : ''}array before rendering the panel`, () => {
      const tagsSchema = {
        type: 'object',
        properties: {Tags: {type: 'array', items: {type: 'string'}}},
        required: ['Tags'],
      };
      component.action().waheActionParameterJsonSchema = of(nested
        ? {type: 'object', properties: {Details: tagsSchema}, required: ['Details']}
        : tagsSchema);
      openPanel();

      const path = nested ? 'Details.Tags' : 'Tags';
      expect(component.form.get(path)?.hasError('required')).toBeTrue();
      expect(tooltip().message).toBe(`Please select a file. Please fix: ${path} (required)`);
      expect(uploadButton().disabled).toBeTrue();
    });
  });

  it('preserves array defaults and allows editing them after rendering', () => {
    component.action().waheActionParameterJsonSchema = of({
      type: 'object',
      properties: {Tags: {type: 'array', items: {type: 'string'}}},
      required: ['Tags'],
    });
    component.action().defaultValues = {Tags: ['Default tag']};
    openPanel();

    expect(component.form.getRawValue()).toEqual({Tags: ['Default tag']});
    expect(fixture.nativeElement.querySelector('formly-form input').value).toBe('Default tag');

    const removeButton: HTMLButtonElement = fixture.nativeElement.querySelector('.delete-button');
    removeButton.click();
    fixture.detectChanges();
    fixture.checkNoChanges();

    expect(component.form.getRawValue()).toEqual({Tags: []});
    expect(tooltip().message).toBe('Please select a file.');
  });

  it('keeps valid selected files and rejects files over the configured size', () => {
    component.action().FileUploadConfiguration.MaxFileSizeBytes = 4;
    const snackBar = TestBed.inject(MatSnackBar);
    spyOn(snackBar, 'open');

    component.onSelect([
      new File(['ok'], 'valid.txt', {type: 'text/plain'}),
      new File(['large'], 'large.txt', {type: 'text/plain'}),
    ]);

    expect(component.files().map(file => file.name)).toEqual(['valid.txt']);
    expect(snackBar.open).toHaveBeenCalled();
  });

  it('uses an icon appropriate for the selected file type', () => {
    expect(component.getIconForFile(new File(['image'], 'photo.png', {type: 'image/png'}))).toBe('image');
    expect(component.getIconForFile(new File(['pdf'], 'document.pdf', {type: 'application/pdf'}))).toBe('assignment');
    expect(component.getIconForFile(new File(['unknown'], 'file.unknown', {type: 'application/unknown'}))).toBe('insert_drive_file');
  });
});

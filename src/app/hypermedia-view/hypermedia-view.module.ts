import {CommonModule} from '@angular/common';
import {HttpClient, provideHttpClient, withInterceptorsFromDi, withXhr} from '@angular/common/http';
import {LOCALE_ID, NgModule} from '@angular/core';

import {ActionsViewComponent} from './actions-view/actions-view.component';
import {ParameterActionComponent} from './actions-view/parameter-action/parameter-action.component';
import {
  ParameterlessActionViewComponent
} from './actions-view/parameterless-action-view/parameterless-action-view.component';
import {ObservableLruCache} from './api-access/observable-lru-cache';
import {EmbeddedEntityViewComponent} from './embedded-entity-view/embedded-entity-view.component';
import {EntityViewComponent} from './entity-view/entity-view.component';
import {HypermediaClientService} from './hypermedia-client.service';
import {HypermediaControlComponent} from './hypermedia-control/hypermedia-control.component';
import {LinkViewComponent} from './link-view/link-view.component';
import {RawViewComponent} from './raw-view/raw-view.component';
import {NonSirenViewComponent} from './non-siren-view/non-siren-view.component';
import {ImagePreviewComponent} from './non-siren-view/image-preview/image-preview.component';
import {TextPreviewComponent} from './non-siren-view/text-preview/text-preview.component';
import {JsonPreviewComponent} from './non-siren-view/json-preview/json-preview.component';
import {SchemaSimplifier} from './siren-parser/schema-simplifier';
import {SirenDeserializer} from './siren-parser/siren-deserializer';
import {ClipboardModule} from 'ngx-clipboard';
import {MatCardModule} from '@angular/material/card';
import {MatButtonModule} from '@angular/material/button';
import {MatDatepickerModule} from '@angular/material/datepicker';
import {MatGridListModule} from '@angular/material/grid-list';
import {MatCheckboxModule} from '@angular/material/checkbox';
import {MatExpansionModule} from '@angular/material/expansion';
import {MatTabsModule} from '@angular/material/tabs';
import {MatTooltipModule} from '@angular/material/tooltip';
import {MatIconModule} from '@angular/material/icon';
import {MatListModule} from '@angular/material/list';
import {MatSelectModule} from '@angular/material/select';
import {MatToolbarModule} from '@angular/material/toolbar';
import {MatInputModule} from '@angular/material/input';
import {FormsModule, ReactiveFormsModule} from '@angular/forms';
import {SettingsModule} from '../settings/settings.module';

import {MatProgressSpinnerModule} from '@angular/material/progress-spinner';
import {MatProgressBarModule} from '@angular/material/progress-bar';

import {NgxJsonViewerModule} from 'ngx-json-viewer';
import {MatMenuModule} from '@angular/material/menu';
import {MatDividerModule} from '@angular/material/divider';
import {ErrorDialogModule} from '../error-dialog/error-dialog.module';
import {FileUploadActionComponent} from './actions-view/file-upload-action/file-upload-action.component';
import {DropzoneComponent, FileInputDirective} from '@ngx-dropzone/cdk';
import {MatStepperModule} from '@angular/material/stepper';
import {FormlyFieldConfig, FormlyModule} from '@ngx-formly/core';
import {FormlyMaterialModule} from '@ngx-formly/material';
import {FormlyFieldDatepicker, FormlyMatDatepickerModule} from '@ngx-formly/material/datepicker';
import {ArrayTypeComponent} from './actions-view/parameter-action/formly-types/array-type';
import {ObjectTypeComponent} from './actions-view/parameter-action/formly-types/object-type';
import {MultiSchemaTypeComponent} from './actions-view/parameter-action/formly-types/multi-schema-type';
import {NullTypeComponent} from './actions-view/parameter-action/formly-types/null-type';
import {MatButtonToggleModule} from '@angular/material/button-toggle';
import {BooleanTypeComponent} from './actions-view/parameter-action/formly-types/boolean-type';
import {AuthService} from './auth.service';
import {DateAdapter, MAT_DATE_FORMATS} from '@angular/material/core';
import {ActionDateAdapter, actionDateFormats} from './actions-view/parameter-action/formly-types/action-date-adapter';
import {FileSizePipe} from '../common/pipes/file-size.pipe';
import {allowEmptyArrayExtension} from "./formly-extensions";
import {PropertyTreeComponent} from "./property-tree/property-tree.component";
import {SearchHighlightComponent} from "./search/search-highlight.component";
import {PageNavigationComponent} from "./page-navigation/page-navigation.component";
import {MatTree, MatTreeNode, MatTreeNodeDef, MatTreeNodePadding, MatTreeNodeToggle} from "@angular/material/tree";
import {MatChipsModule} from '@angular/material/chips';
import {MatSlideToggleModule} from '@angular/material/slide-toggle';

@NgModule({
    exports: [HypermediaControlComponent],
    imports: [
        CommonModule,
        FormlyMatDatepickerModule,
        MatCardModule,
        MatButtonModule,
        MatGridListModule,
        MatCheckboxModule,
        MatExpansionModule,
        MatTabsModule,
        MatTooltipModule,
        MatIconModule,
        MatToolbarModule,
        MatListModule,
        MatInputModule,
        MatSelectModule,
        MatDatepickerModule,
        MatMenuModule,
        MatDividerModule,
        MatButtonToggleModule,
        MatSlideToggleModule,
        ErrorDialogModule,
        MatProgressSpinnerModule,
        MatProgressBarModule,
        NgxJsonViewerModule,
        ReactiveFormsModule,
        FormlyModule.forRoot({
            extras: {
                showValidation: field => (field.field.type !== 'date' || !field.field.focus) &&
                    (!!field.formControl?.touched || !!field.options.parentForm?.submitted || !!field.field.validation?.show),
            },
            extensions: [
                { name: 'fix-allow-empty-arrays', extension: allowEmptyArrayExtension }
            ],
            validationMessages: [
                { name: 'required', message: 'This field is required' },
                { name: 'matDatepickerParse', message: 'Wrong date format or invalid date. Use your local format.' },
                { name: 'type', message: typeValidationMessage },
                { name: 'minLength', message: minLengthValidationMessage },
                { name: 'maxLength', message: maxLengthValidationMessage },
                { name: 'min', message: minValidationMessage },
                { name: 'max', message: maxValidationMessage },
                { name: 'multipleOf', message: multipleOfValidationMessage },
                {
                    name: 'exclusiveMinimum',
                    message: exclusiveMinimumValidationMessage,
                },
                {
                    name: 'exclusiveMaximum',
                    message: exclusiveMaximumValidationMessage,
                },
                { name: 'minItems', message: minItemsValidationMessage },
                { name: 'maxItems', message: maxItemsValidationMessage },
                { name: 'uniqueItems', message: 'should NOT have duplicate items' },
                { name: 'const', message: constValidationMessage },
            ],
            types: [
                {
                    name: 'null',
                    component: NullTypeComponent,
                    wrappers: ['form-field'],
                },
                {
                    name: 'array',
                    component: ArrayTypeComponent
                },
                { name: 'object', component: ObjectTypeComponent },
                { name: 'multischema', component: MultiSchemaTypeComponent },
                {
                    name: 'boolean',
                    component: BooleanTypeComponent,
                    wrappers: ['form-field'],
                },
                {
                    name: 'date',
                    component: FormlyFieldDatepicker,
                    wrappers: ['form-field'],
                }
            ],
        }),
        FormlyMaterialModule,
        ClipboardModule,
        FormsModule,
        SettingsModule,
        DropzoneComponent,
        FileInputDirective,
        MatStepperModule,
        MatButtonToggleModule,
        MatTree,
        MatTreeNode,
        MatTreeNodePadding,
        MatTreeNodeDef,
        MatTreeNodeToggle,
        MatChipsModule,
        HypermediaControlComponent,
        PropertyTreeComponent,
        SearchHighlightComponent,
        PageNavigationComponent,
        LinkViewComponent,
        EmbeddedEntityViewComponent,
        EntityViewComponent,
        RawViewComponent,
        NonSirenViewComponent,
        ImagePreviewComponent,
        TextPreviewComponent,
        JsonPreviewComponent,
        ActionsViewComponent,
        ParameterlessActionViewComponent,
        ParameterActionComponent,
        FileUploadActionComponent,
        ArrayTypeComponent,
        ObjectTypeComponent,
        MultiSchemaTypeComponent,
        NullTypeComponent,
        BooleanTypeComponent,
        FileSizePipe
    ],
    providers: [
        { provide: DateAdapter, useClass: ActionDateAdapter },
        { provide: MAT_DATE_FORMATS, useValue: actionDateFormats },
        HypermediaClientService,
        AuthService,
        ObservableLruCache,
        SirenDeserializer,
        SchemaSimplifier,
        HttpClient,
        provideHttpClient(withXhr(), withInterceptorsFromDi()),
        {
            provide: LOCALE_ID,
            useValue: navigator.language,
        },
    ]
})
export class HypermediaViewModule {}

export function minItemsValidationMessage(
  error: any,
  field: FormlyFieldConfig,
) {
  return `should NOT have fewer than ${(field.props ?? {})['minItems']} items`;
}

export function maxItemsValidationMessage(
  error: any,
  field: FormlyFieldConfig,
) {
  return `should NOT have more than ${(field.props ?? {})['maxItems']} items`;
}

export function minLengthValidationMessage(
  error: any,
  field: FormlyFieldConfig,
) {
  return `should NOT be shorter than ${field.props?.minLength} characters`;
}

export function maxLengthValidationMessage(
  error: any,
  field: FormlyFieldConfig,
) {
  return `should NOT be longer than ${field.props?.maxLength} characters`;
}

export function minValidationMessage(error: any, field: FormlyFieldConfig) {
  return `should be >= ${field.props?.min}`;
}

export function maxValidationMessage(error: any, field: FormlyFieldConfig) {
  return `should be <= ${field.props?.max}`;
}

export function multipleOfValidationMessage(
  error: any,
  field: FormlyFieldConfig,
) {
  return `should be multiple of ${field.props?.step}`;
}

export function exclusiveMinimumValidationMessage(
  error: any,
  field: FormlyFieldConfig,
) {
  return `should be > ${field.props?.step}`;
}

export function exclusiveMaximumValidationMessage(
  error: any,
  field: FormlyFieldConfig,
) {
  return `should be < ${field.props?.step}`;
}

export function constValidationMessage(error: any, field: FormlyFieldConfig) {
  return `should be equal to constant "${(field.props ?? {})['const']}"`;
}

export function typeValidationMessage({ schemaType }: any) {
  return `should be "${schemaType[0]}".`;
}

import { isStandalone } from '@angular/core';
import { AppComponent } from './app.component';
import { AliasPageComponent } from './alias-page/alias-page.component';
import { ConfirmationDialogComponent } from './common/confirmation-dialog/confirmation-dialog.component';
import { FileSizePipe } from './common/pipes/file-size.pipe';
import { ErrorModalDialogComponent } from './error-dialog/error-modal-dialog/error-modal-dialog.component';
import { ProblemDetailsViewComponent } from './error-dialog/problem-details-view/problem-details-view.component';
import { ActionsViewComponent } from './hypermedia-view/actions-view/actions-view.component';
import { FileUploadActionComponent } from './hypermedia-view/actions-view/file-upload-action/file-upload-action.component';
import { ParameterActionComponent } from './hypermedia-view/actions-view/parameter-action/parameter-action.component';
import { ParameterlessActionViewComponent } from './hypermedia-view/actions-view/parameterless-action-view/parameterless-action-view.component';
import { ArrayTypeComponent } from './hypermedia-view/actions-view/parameter-action/formly-types/array-type';
import { BooleanTypeComponent } from './hypermedia-view/actions-view/parameter-action/formly-types/boolean-type';
import { MultiSchemaTypeComponent } from './hypermedia-view/actions-view/parameter-action/formly-types/multi-schema-type';
import { NullTypeComponent } from './hypermedia-view/actions-view/parameter-action/formly-types/null-type';
import { ObjectTypeComponent } from './hypermedia-view/actions-view/parameter-action/formly-types/object-type';
import { EmbeddedEntityViewComponent } from './hypermedia-view/embedded-entity-view/embedded-entity-view.component';
import { EntityViewComponent } from './hypermedia-view/entity-view/entity-view.component';
import { HypermediaControlComponent } from './hypermedia-view/hypermedia-control/hypermedia-control.component';
import { LinkViewComponent } from './hypermedia-view/link-view/link-view.component';
import { NonSirenViewComponent } from './hypermedia-view/non-siren-view/non-siren-view.component';
import { ImagePreviewComponent } from './hypermedia-view/non-siren-view/image-preview/image-preview.component';
import { JsonPreviewComponent } from './hypermedia-view/non-siren-view/json-preview/json-preview.component';
import { TextPreviewComponent } from './hypermedia-view/non-siren-view/text-preview/text-preview.component';
import { PageNavigationComponent } from './hypermedia-view/page-navigation/page-navigation.component';
import { PropertyTreeComponent } from './hypermedia-view/property-tree/property-tree.component';
import { RawViewComponent } from './hypermedia-view/raw-view/raw-view.component';
import { SearchHighlightComponent } from './hypermedia-view/search/search-highlight.component';
import { MainPageComponent } from './main-page/main-page.component';
import { GeneralSettingsPageComponent } from './settings/general-settings-page/general-settings-page.component';
import { SettingsMenuComponent } from './settings/settings-menu/settings-menu.component';
import { SettingsViewComponent } from './settings/settings-view/settings-view.component';
import { SiteSettingsComponent } from './settings/site-settings/site-settings.component';
import { SiteSettingsPageComponent } from './settings/site-settings-page/site-settings-page.component';

describe('Standalone application declarations', () => {
  for (const declaration of [AppComponent, AliasPageComponent, ConfirmationDialogComponent, FileSizePipe,
    ErrorModalDialogComponent, ProblemDetailsViewComponent, ActionsViewComponent, FileUploadActionComponent,
    ParameterActionComponent, ParameterlessActionViewComponent, ArrayTypeComponent, BooleanTypeComponent,
    MultiSchemaTypeComponent, NullTypeComponent, ObjectTypeComponent, EmbeddedEntityViewComponent,
    EntityViewComponent, HypermediaControlComponent, LinkViewComponent, NonSirenViewComponent,
    ImagePreviewComponent, JsonPreviewComponent, TextPreviewComponent, PageNavigationComponent,
    PropertyTreeComponent, RawViewComponent, SearchHighlightComponent, MainPageComponent,
    GeneralSettingsPageComponent, SettingsMenuComponent, SettingsViewComponent, SiteSettingsComponent,
    SiteSettingsPageComponent]) {
    it(`${declaration.name} is standalone`, () => {
      expect(isStandalone(declaration)).toBeTrue();
    });
  }
});

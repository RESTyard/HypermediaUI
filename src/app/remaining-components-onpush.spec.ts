import { Type } from '@angular/core';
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
import { LinkViewComponent } from './hypermedia-view/link-view/link-view.component';
import { NonSirenViewComponent } from './hypermedia-view/non-siren-view/non-siren-view.component';
import { ImagePreviewComponent } from './hypermedia-view/non-siren-view/image-preview/image-preview.component';
import { PageNavigationComponent } from './hypermedia-view/page-navigation/page-navigation.component';
import { PropertyTreeComponent } from './hypermedia-view/property-tree/property-tree.component';
import { SearchHighlightComponent } from './hypermedia-view/search/search-highlight.component';
import { MainPageComponent } from './main-page/main-page.component';
import { GeneralSettingsPageComponent } from './settings/general-settings-page/general-settings-page.component';
import { SettingsMenuComponent } from './settings/settings-menu/settings-menu.component';
import { SettingsViewComponent } from './settings/settings-view/settings-view.component';
import { SiteSettingsComponent } from './settings/site-settings/site-settings.component';
import { SiteSettingsPageComponent } from './settings/site-settings-page/site-settings-page.component';

// Configuration guard complements the rendering/workflow tests. Formly creates its types dynamically.
describe('Remaining components OnPush configuration', () => {
  for (const component of [ProblemDetailsViewComponent, ActionsViewComponent, FileUploadActionComponent,
    ParameterActionComponent, ParameterlessActionViewComponent, ArrayTypeComponent, BooleanTypeComponent,
    MultiSchemaTypeComponent, NullTypeComponent, ObjectTypeComponent, EmbeddedEntityViewComponent,
    LinkViewComponent, NonSirenViewComponent, ImagePreviewComponent, PageNavigationComponent,
    PropertyTreeComponent, SearchHighlightComponent, MainPageComponent, GeneralSettingsPageComponent,
    SettingsMenuComponent, SettingsViewComponent, SiteSettingsComponent, SiteSettingsPageComponent]) {
    it(`${component.name} uses OnPush`, () => {
      const definition = (component as Type<unknown> & { ɵcmp: { onPush: boolean } }).ɵcmp;
      expect(definition.onPush).toBeTrue();
    });
  }
});

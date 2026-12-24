import { Component, ViewContainerRef, inject } from '@angular/core';
import { ErrorDialogContainerProvider } from './error-dialog/application-root.provider';
import { SettingsService } from './settings/services/settings.service';

@Component({
    selector: 'app-root',
    templateUrl: './app.component.html',
    styleUrls: ['./app.component.scss'],
    standalone: false
})
export class AppComponent {
  private readonly applicationRootProvider = inject(ErrorDialogContainerProvider);
  private readonly viewContainerReference = inject(ViewContainerRef);

  public readonly title = 'Hypermedia UI';

  constructor() {
    // inject settings service so current settings are loaded
    inject(SettingsService);
    this.applicationRootProvider.pushContainer(this.viewContainerReference);
  }

}

import { Component, inject } from '@angular/core';
import { MatDialogRef, MatDialogClose } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { SettingsService } from '../services/settings.service';
import { MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatTooltip } from '@angular/material/tooltip';
import { MatTabGroup, MatTab, MatTabLabel } from '@angular/material/tabs';
import { GeneralSettingsPageComponent } from '../general-settings-page/general-settings-page.component';
import { SiteSettingsPageComponent } from '../site-settings-page/site-settings-page.component';

@Component({
    selector: 'app-settings-view',
    templateUrl: './settings-view.component.html',
    styleUrls: ['./settings-view.component.scss'],
    imports: [MatIconButton, MatDialogClose, MatIcon, MatTooltip, MatTabGroup, MatTab, MatTabLabel, GeneralSettingsPageComponent, SiteSettingsPageComponent]
})
export class SettingsViewComponent {
  private readonly settingsService = inject(SettingsService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly dialogRef = inject<MatDialogRef<SettingsViewComponent>>(MatDialogRef);


  constructor() {
    // afterClosed fires after the dialog component is destroyed; keep this one-shot subscription alive.
    this.dialogRef.afterClosed().subscribe(() => {
      this.settingsService.SaveCurrentSettings();
      this.snackBar.open("Settings saved.");
    })
  }

}

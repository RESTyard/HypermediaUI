import { Component, inject } from '@angular/core';
import { MatDialogRef} from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { SettingsService } from '../services/settings.service';

@Component({
    selector: 'app-settings-view',
    templateUrl: './settings-view.component.html',
    styleUrls: ['./settings-view.component.scss'],
    standalone: false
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

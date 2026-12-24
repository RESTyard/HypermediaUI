import { Component, inject } from '@angular/core';
import {MatDialog} from '@angular/material/dialog';
import { SettingsViewComponent } from '../settings-view/settings-view.component';
import { MatIconButton } from '@angular/material/button';
import { MatTooltip } from '@angular/material/tooltip';
import { MatIcon } from '@angular/material/icon';

@Component({
    selector: 'app-settings-menu',
    templateUrl: './settings-menu.component.html',
    styleUrls: ['./settings-menu.component.scss'],
    imports: [MatIconButton, MatTooltip, MatIcon]
})
export class SettingsMenuComponent {
  private readonly dialog = inject(MatDialog);


  openSiteSettings() {
    this.dialog.open(SettingsViewComponent, {
      height: '80%',
      width: '80%',
    });
  }
}

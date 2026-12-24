import { Component, input, output } from '@angular/core';
import {ThemePalette} from "@angular/material/core";
import { ProblemDetailsError } from '../problem-details-error';

@Component({
    selector: 'app-error-dialog',
    templateUrl: './error-modal-dialog.component.html',
    styleUrls: ['./error-modal-dialog.component.scss'],
    standalone: false
})
export class ErrorModalDialogComponent {
  public readonly title = input('Error');
  public readonly message = input('Critical Error raiseed');
  public readonly color = input<ThemePalette>("warn");

  public readonly problemDetailsError = input<ProblemDetailsError | null>(null);

  public readonly reload = output<void>();
  public readonly navigateBack = output<void>();
  public readonly gotoEntryPoint = output<void>();
  public readonly exitApi = output<void>();

  constructor() {
    this.reload.subscribe(() => location.reload());
  }
}

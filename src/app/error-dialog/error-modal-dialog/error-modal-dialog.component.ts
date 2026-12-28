import { Component, input, output } from '@angular/core';
import {ThemePalette} from "@angular/material/core";
import { ProblemDetailsError } from '../problem-details-error';
import { MatCard, MatCardTitle, MatCardContent } from '@angular/material/card';
import { ProblemDetailsViewComponent } from '../problem-details-view/problem-details-view.component';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';

@Component({
    selector: 'app-error-dialog',
    templateUrl: './error-modal-dialog.component.html',
    styleUrls: ['./error-modal-dialog.component.scss'],
    imports: [MatCard, MatCardTitle, MatCardContent, ProblemDetailsViewComponent, MatButton, MatIcon]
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

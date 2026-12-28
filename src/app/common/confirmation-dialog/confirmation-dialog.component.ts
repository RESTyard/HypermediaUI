import { Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef, MatDialogTitle, MatDialogContent, MatDialogActions } from '@angular/material/dialog';
import { CdkScrollable } from '@angular/cdk/scrolling';
import { MatButton } from '@angular/material/button';

export interface ConfirmationDialogData {
  title: string;
  message: string;
}

@Component({
    selector: 'app-confirmation-dialog',
    templateUrl: './confirmation-dialog.component.html',
    styleUrls: ['./confirmation-dialog.component.scss'],
    imports: [MatDialogTitle, CdkScrollable, MatDialogContent, MatDialogActions, MatButton]
})
export class ConfirmationDialogComponent {
  public readonly dialogRef = inject<MatDialogRef<ConfirmationDialogComponent, boolean>>(MatDialogRef);
  public readonly data = inject<ConfirmationDialogData>(MAT_DIALOG_DATA);


  onCancel(): void {
    this.dialogRef.close(false);
  }

  onConfirm(): void {
    this.dialogRef.close(true);
  }
}

export function doWithConfirmation(configs: HypermediaUI.IActionClassConfiguration[], dialog: MatDialog, doAction: () => void) {
  if (configs.length > 0) {
    const config = configs[0];
    const dialogRef = dialog.open(ConfirmationDialogComponent, {
      data: {
        title: config.title,
        message: config.message
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        doWithConfirmation(configs.slice(1), dialog, doAction);
      }
    });
  } else {
    doAction();
  }
}

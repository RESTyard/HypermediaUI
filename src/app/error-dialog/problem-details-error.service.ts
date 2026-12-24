import { Injectable, inject } from "@angular/core";
import {ErrorDialogPresenter} from "./error-dialog-presenter.service";
import {ProblemDetailsError} from "./problem-details-error";

@Injectable()
export class ProblemDetailsErrorService {
  private errorDialog = inject(ErrorDialogPresenter);


  public showProblemDetailsDialog(error: ProblemDetailsError) {
    this.errorDialog.openProblemDetails(error);
  }

  public showErrorDialog(title: string, message: string) {
    this.errorDialog.open(title, message);
  }
}

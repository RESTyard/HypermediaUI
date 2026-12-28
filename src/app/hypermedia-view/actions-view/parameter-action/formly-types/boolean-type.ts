import {Component, DestroyRef, inject, OnInit, signal, ViewEncapsulation} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import { FormlyFieldCheckbox } from '@ngx-formly/material/checkbox';
import { FormlyFieldConfig, FormlyModule } from '@ngx-formly/core';
import { MAT_CHECKBOX_DEFAULT_OPTIONS, MatCheckbox } from '@angular/material/checkbox';
import { ReactiveFormsModule } from '@angular/forms';

@Component({
    selector: 'boolean-type',
    template: `
    <mat-checkbox
      [indeterminate]="state() === 0"
      [formControl]="formControl"
      [formlyAttributes]="field"
      (click)="click($event)"
    >
      {{ props.label }}
    </mat-checkbox>
  `,
    // the form field around the checkbox is outside this component
    styles: `
      /* beats the 16px of .mdc-text-field--no-label .mat-mdc-form-field-infix */
      .mat-mdc-form-field .mat-mdc-text-field-wrapper .mat-mdc-form-field-infix:has(> boolean-type) {
        padding-top: 8px;
        padding-bottom: 8px;
      }

      /* aligns the box with the text of other fields, the box's touch target pads it */
      boolean-type .mat-mdc-checkbox {
        margin-left: calc((var(--mat-checkbox-state-layer-size, 40px) - 18px) / -2);
      }
    `,
    encapsulation: ViewEncapsulation.None,
    // The custom two/three-state cycle owns the value; avoid Material toggling it before click().
    providers: [{ provide: MAT_CHECKBOX_DEFAULT_OPTIONS, useValue: { clickAction: 'noop' } }],
    imports: [MatCheckbox, ReactiveFormsModule, FormlyModule]
})
export class BooleanTypeComponent extends FormlyFieldCheckbox implements OnInit {
  private readonly stateValue = signal(-1);
  public readonly state = this.stateValue.asReadonly();
  private readonly destroyRef = inject(DestroyRef);
  isNullable: boolean = false;

  prePopulate(field: FormlyFieldConfig) {
    // Let Formly apply the initial value before creating controls and checking bindings.
    if (field.defaultValue === undefined) {
      field.defaultValue = this.allowsNull(field) ? null : false;
    }
  }

  ngOnInit() {
    this.isNullable = this.allowsNull(this.field);
    this.updateState(this.formControl.value);
    this.formControl.valueChanges.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(value => this.updateState(value));
  }

  private updateState(value: unknown) {
    this.stateValue.set(value === true ? 1 : this.isNullable && value == null ? 0 : -1);
  }

  private allowsNull(field: FormlyFieldConfig): boolean {
    const schemaType = (field.validators ?? {})['type']?.schemaType;
    return Array.isArray(schemaType) &&
      (schemaType.includes(null) || schemaType.includes('null'));
  }

  click(_event: PointerEvent) {
    this.formControl.markAsDirty();
    if (!this.isNullable) {
      this.formControl.setValue(!this.formControl.value);
      return;
    }
    switch (this.state()) {
      case -1: {
        this.formControl.setValue(null);
        break;
      }
      case 0: {
        this.formControl.setValue(true);
        break;
      }
      case 1: {
        this.formControl.setValue(false);
        break;
      }
    }
  }
}

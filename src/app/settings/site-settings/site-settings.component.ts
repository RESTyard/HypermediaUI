import { ChangeDetectorRef, Component, computed, DestroyRef, ElementRef, input, OnInit, output, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatExpansionPanel, MatExpansionPanelHeader, MatExpansionPanelTitle, MatExpansionPanelDescription } from '@angular/material/expansion';
import { AbstractControl, FormBuilder, FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ErrorStateMatcher } from '@angular/material/core';
import { AppSettings, HeaderSetting, SiteSetting } from '../app-settings';
import { Store } from '@ngrx/store';
import {
  addHeader,
  globalHeaderTarget,
  HeaderTarget,
  removeHeader,
  setHeaderHidden,
  siteHeaderTarget,
  updateHeader,
  updateSiteUrl,
} from 'src/app/store/appsettings.actions';
import { siteHostValidator } from './site-host.validator';
import { MatIcon } from '@angular/material/icon';
import { MatTooltip } from '@angular/material/tooltip';
import { MatFormField, MatLabel, MatInput, MatError } from '@angular/material/input';

@Component({
    selector: 'app-site-settings',
    templateUrl: './site-settings.component.html',
    styleUrls: ['./site-settings.component.scss'],
    imports: [MatExpansionPanel, MatExpansionPanelHeader, MatExpansionPanelTitle, MatIcon, MatExpansionPanelDescription, MatTooltip, MatFormField, MatLabel, MatInput, ReactiveFormsModule, MatError]
})
export class SiteSettingsComponent implements OnInit {
  private formBuilder = inject(FormBuilder);
  private store = inject<Store<{
    appSettings: AppSettings;
}>>(Store);

  public readonly siteSetting = input<SiteSetting | undefined>(new SiteSetting());
  private readonly defaultSiteSetting = new SiteSetting();
  private readonly currentSiteSetting = computed(() => this.siteSetting() ?? this.defaultSiteSetting);
  public readonly urlEditable = input(true);
  public readonly canBeDeleted = input(true);
  public readonly headline = input('');
  public readonly isGlobal = input(false);
  /** Hosts of all site specific settings, to reject duplicates. */
  public readonly siteUrls = input<string[]>([]);

  public readonly deleteRequested = output<void>();
  public readonly siteUrlChanging = output<{ previousSiteUrl: string, newSiteUrl: string }>();
  public urlFormControl: FormControl = new FormControl();
  private readonly headerFormGroupsState = signal<FormGroup[]>([]);
  public readonly headerFormGroups = this.headerFormGroupsState.asReadonly();
  private readonly destroyRef = inject(DestroyRef);
  private readonly changeDetector = inject(ChangeDetectorRef);
  private panel = viewChild.required(MatExpansionPanel);
  private hostInput = viewChild<ElementRef<HTMLInputElement>>('hostInput');
  /** Shows host errors while typing, not only after leaving the field. */
  readonly hostErrorStateMatcher: ErrorStateMatcher = {
    isErrorState: (control: AbstractControl | null) => !!control && control.invalid && (control.dirty || control.touched),
  };

  ngOnInit(): void {
    const siteSetting = this.currentSiteSetting();
    this.urlFormControl = new FormControl(siteSetting.siteUrl, {
      validators: siteHostValidator(() => this.siteUrls().filter(url => url !== this.currentSiteSetting().siteUrl)),
    });
    // show problems of stored hosts right away, except for a site that was just added
    if (siteSetting.siteUrl !== "" && this.urlFormControl.invalid) {
      this.urlFormControl.markAsTouched();
    }


    const headers = siteSetting.headers;
    this.headerFormGroupsState.set(Array
      .from(headers.entries())
      .map(([key, header]) => this.AddHeaderFormControl(key, header)));
    this.urlFormControl.valueChanges.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.changeDetector.markForCheck());
  }

  private AddHeaderFormControl(initialKey: string, header: HeaderSetting): FormGroup {
    let key = initialKey;
    let value = header.value;
    let hidden = header.hidden;
    const keyControl = new FormControl(key, {updateOn: 'blur'});
    keyControl.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(v => {
      v = (v ?? "").trim();
      if (key === "") {
        this.store.dispatch(addHeader({ target: this.headerTarget, key: v, value: value, hidden: hidden }));
      } else {
        this.store.dispatch(updateHeader({ target: this.headerTarget, previousKey: key, newKey: v, newValue: value }));
      }
      key = v;
    });

    const valueControl = new FormControl(value, {updateOn: 'blur'});
    valueControl.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(v => {
      v = (v ?? "").trim();
      if (key !== "") {
        this.store.dispatch(updateHeader({ target: this.headerTarget, previousKey: key, newKey: key, newValue: v }));
      }
      value = v;
    });

    const hiddenControl = new FormControl(hidden);
    hiddenControl.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(v => {
      hidden = !!v;
      if (key !== "") {
        this.store.dispatch(setHeaderHidden({ target: this.headerTarget, key, hidden }));
      }
    });

    const result = this.formBuilder.group({
      key: keyControl,
      value: valueControl,
      hidden: hiddenControl,
    });
    result.valueChanges.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.changeDetector.markForCheck());
    return result;
  }

  focusHost() {
    this.panel().open();
    // the input can only take the focus once the opened panel shows it
    setTimeout(() => this.hostInput()?.nativeElement.focus());
  }

  /** Stores the host when leaving the field. An invalid host is not stored, the previous one stays in effect. */
  commitHost() {
    if (this.urlFormControl.invalid) return;
    const host = (this.urlFormControl.value as string).trim();
    const previousSiteUrl = this.currentSiteSetting().siteUrl;
    if (host === previousSiteUrl) return;
    this.siteUrlChanging.emit({ previousSiteUrl, newSiteUrl: host });
    this.store.dispatch(updateSiteUrl({ previousSiteUrl, newSiteUrl: host }));
  }

  private get headerTarget(): HeaderTarget {
    return this.isGlobal() ? globalHeaderTarget : siteHeaderTarget(this.currentSiteSetting().siteUrl);
  }

  toggleHidden(headerFormGroup: FormGroup) {
    const hidden = headerFormGroup.controls['hidden'];
    hidden.setValue(!hidden.value);
  }

  addHeader() {
    this.headerFormGroupsState.update(groups => [...groups, this.AddHeaderFormControl('', new HeaderSetting())]);
  }

  // the panel outlives store updates, so the row is removed here; renamed keys move in the store's map, so look up by key
  removeHeader(index: number) {
    const key = ((this.headerFormGroups()[index]?.value.key as string | null) ?? "").trim();
    if (key !== "" && this.currentSiteSetting().headers.has(key)) {
      this.store.dispatch(removeHeader({ target: this.headerTarget, key }));
    }
    this.headerFormGroupsState.update(groups => groups.filter((_, row) => row !== index));
  }

  removeSite() {
    this.deleteRequested.emit();
  }
}

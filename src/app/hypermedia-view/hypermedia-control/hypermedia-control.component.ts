import {Component, DestroyRef, ElementRef, HostListener, inject, viewChild, computed, effect, signal, untracked} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {HypermediaClientService} from '../hypermedia-client.service';
import {ActivatedRoute, Router} from '@angular/router';
import {ApiPath} from '../api-path';
import {AppSettings} from 'src/app/settings/app-settings';
import {Store} from '@ngrx/store';
import {AppConfig} from 'src/app.config.service';
import {selectEffectiveGeneralSettings} from 'src/app/store/selectors';
import {combineLatest} from 'rxjs';
import {CurrentEntryPoint} from 'src/app/store/entrypoint.reducer';
import {AuthService} from "../auth.service";
import {updateGeneralAppSettings} from 'src/app/store/appsettings.actions';
import {MediaTypes} from "../MediaTypes";
import {GlobalNavigationEvents} from "../../global-navigation.events";
import {EntitySearchService} from "../search/entity-search.service";
import {SearchOptions} from "../search/entity-search";
import {SettingsService} from "../../settings/services/settings.service";
import {EmbeddedNavigationService} from "../page-navigation/embedded-navigation.service";
import { keyHandlingElements, PageNavigationComponent } from "../page-navigation/page-navigation.component";
import { MatToolbar } from '@angular/material/toolbar';
import { MatIcon } from '@angular/material/icon';
import { MatTooltip } from '@angular/material/tooltip';
import { NgClass } from '@angular/common';
import { SettingsMenuComponent } from '../../settings/settings-menu/settings-menu.component';
import { MatIconButton, MatButton } from '@angular/material/button';
import { MatProgressBar } from '@angular/material/progress-bar';
import { MatMenuTrigger, MatMenu } from '@angular/material/menu';
import { MatSlideToggle } from '@angular/material/slide-toggle';
import { MatDivider } from '@angular/material/list';
import { MatButtonToggleGroup, MatButtonToggle } from '@angular/material/button-toggle';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { RawViewComponent } from '../raw-view/raw-view.component';
import { NonSirenViewComponent } from '../non-siren-view/non-siren-view.component';
import { EntityViewComponent } from '../entity-view/entity-view.component';

interface SearchOptionDefinition {
  key: keyof SearchOptions;
  label: string;
  // has no effect on the plain text search of the raw view
  entityOnly: boolean;
}

@Component({
    selector: 'app-hypermedia-control',
    templateUrl: './hypermedia-control.component.html',
    styleUrls: ['./hypermedia-control.component.scss'],
    imports: [MatToolbar, MatIcon, MatTooltip, NgClass, SettingsMenuComponent, MatIconButton, MatProgressBar, MatButton, MatMenuTrigger, MatMenu, MatSlideToggle, MatDivider, MatButtonToggleGroup, ReactiveFormsModule, FormsModule, MatButtonToggle, RawViewComponent, NonSirenViewComponent, EntityViewComponent, PageNavigationComponent]
})
export class HypermediaControlComponent {
  private hypermediaClient = inject(HypermediaClientService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private authService = inject(AuthService);
  protected search = inject(EntitySearchService);
  private settingsService = inject(SettingsService);
  private embeddedNavigation = inject(EmbeddedNavigationService);
  private searchInput = viewChild<ElementRef<HTMLInputElement>>('searchInput');
  private readonly destroyRef = inject(DestroyRef);
  private store = inject<Store<{
    appSettings: AppSettings;
    appConfig: AppConfig;
    currentEntryPoint: CurrentEntryPoint;
}>>(Store);

  public readonly rawResponse = this.hypermediaClient.rawObject;
  public readonly contentType = this.hypermediaClient.contentType;
  public readonly hto = this.hypermediaClient.hypermediaObject;
  public readonly navPaths = this.hypermediaClient.navPaths;
  public readonly isBusy = this.hypermediaClient.isBusy;
  public readonly CurrentEntryPoint = computed(() => this.navPaths()[0] ?? "");
  private readonly entryPointUrl = computed(() => {
    const navPaths = this.navPaths();
    return navPaths.length > 0 ? new URL(navPaths[0]) : undefined;
  });
  public readonly CurrentHost = computed(() => this.entryPointUrl()?.host ?? "");
  public readonly MediaTypes = MediaTypes;
  public readonly generalSettings = this.store.selectSignal(selectEffectiveGeneralSettings);
  public readonly showSettingsIcon = this.store.selectSignal(state => !state.appConfig.disableDeveloperControls);
  public readonly userName = this.authService.userName;
  public readonly allowOnlyConfiguredEntryPoints = this.store.selectSignal(state => !state.appConfig.onlyAllowConfiguredEntryPoints);
  public readonly IsInsecureConnection = computed(() => this.entryPointUrl()?.protocol === "http:");
  public readonly title = this.store.selectSignal(state => state.currentEntryPoint.title ?? "Hypermedia UI");
  private readonly showRawState = signal(false);
  public readonly showRaw = this.showRawState.asReadonly();
  private readonly isRawViewShown = computed(() => this.generalSettings().showRawTab && this.showRaw());
  public readonly isSearchAvailable = computed(() => {
    if (!this.generalSettings().showSearch) return false;
    if (this.isRawViewShown()) return true;
    const contentType = this.contentType();
    return !contentType || contentType.toLowerCase() === MediaTypes.Siren.toLowerCase();
  });
  // the user's own settings, unlike GeneralSettings not narrowed by the app config
  private readonly userGeneralSettings = this.store.selectSignal(state => state.appSettings.generalSettings);

  protected readonly searchScopeOptions: SearchOptionDefinition[] = [
    { key: 'propertyValues', label: 'Property values', entityOnly: true },
    { key: 'propertyNames', label: 'Property names', entityOnly: true },
    { key: 'titles', label: 'Titles & classes', entityOnly: true },
    { key: 'linkRelations', label: 'Link relations', entityOnly: true },
    { key: 'embeddedRelations', label: 'Embedded entity relations', entityOnly: true },
    { key: 'actions', label: 'Actions', entityOnly: true },
  ];
  protected readonly searchModifierOptions: SearchOptionDefinition[] = [
    { key: 'caseSensitive', label: 'Case sensitive', entityOnly: false },
    { key: 'regex', label: 'Regular expression', entityOnly: false },
  ];

  constructor() {
    const router = this.router;
    const globalNavigationEvents = inject(GlobalNavigationEvents);
    const store = this.store;

    effect(() => {
      const hto = this.hto();
      untracked(() => {
        this.search.setEntity(hto);
        this.embeddedNavigation.reset();
      });
    });
    effect(() => {
      const rawResponse = this.rawResponse();
      untracked(() => this.search.setRawObject(rawResponse));
    });
    effect(() => {
      this.hto();
      this.contentType();
      this.isRawViewShown();
      untracked(() => this.updateEmbeddedNavigation());
    });
    effect(() => {
      const isRawViewShown = this.isRawViewShown();
      untracked(() => this.search.rawMode.set(isRawViewShown));
    });

    effect(() => {
      const generalSettings = this.generalSettings();
      untracked(() => {
        this.search.showClasses.set(generalSettings.showClasses);
        this.search.setOptions(generalSettings.searchOptions);
      });
    });

    globalNavigationEvents.onExitApi
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: _ => this.exitApi(),
      });

    combineLatest(
      [
        store.select(state => state.appConfig),
        store.select(state => state.currentEntryPoint),
      ])
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: tuple => {
          const [appConfig, currentEntryPoint] = tuple;
          if (appConfig.onlyAllowConfiguredEntryPoints && (currentEntryPoint.path === undefined || currentEntryPoint.path === 'hui')) {
            router.navigate(['']);
          }
        }
      });

    this.route.queryParams
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(params => {
        const apiPath = new ApiPath();
        apiPath.initFromRouterParams(params);

        if (!this.hypermediaClient.currentApiPath.isEqual(apiPath)) {
          this.hypermediaClient.NavigateToApiPath(apiPath);
        }
      });
  }

  public getUrlShortName(url: string): string {
    const index = url.lastIndexOf('/');
    if (index === -1) {
      return url;
    }

    const lastSegment = url.substring(index + 1);
    const queryStartIndex = lastSegment.indexOf('?');

    let shortName: string;
    if (queryStartIndex !== -1) {
      shortName = lastSegment.substring(0, queryStartIndex);
    } else {
      shortName = lastSegment;
    }

    const decoded = decodeURIComponent(shortName);
    return decoded;
  }

  public getBrowserUrl(url: string) {
    return this.hypermediaClient.getBrowserUrl(url);
  }

  public navigateLink(url: string) {
    this.hypermediaClient.Navigate(url);
  }

  /**
   * A clicked toggle would keep the focus and handle the arrow keys itself, so the page shortcuts
   * would not work until the user clicks into the page. Toggles used by keyboard (detail 0) keep it.
   */
  public releaseToggleFocus(event: MouseEvent) {
    if (event.detail > 0 && document.activeElement instanceof HTMLElement) document.activeElement.blur();
  }

  /**
   * Jumping to a hit leaves the search box, so the page navigation keys continue from the hit.
   * All other keys, e.g. Home and End, keep editing the query.
   */
  public onSearchKeydown(event: KeyboardEvent) {
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    switch (event.key) {
      case 'Enter':
        if (event.shiftKey) this.search.previous(); else this.search.next();
        break;
      case 'PageDown':
        this.search.next();
        break;
      case 'PageUp':
        this.search.previous();
        break;
      case 'Escape':
        this.searchInput()?.nativeElement.blur();
        event.preventDefault();
        return;
      default:
        return;
    }
    event.preventDefault();
    // stay in the box while there is nothing to jump to, e.g. to fix the query
    if (this.search.hits().length > 0) this.searchInput()?.nativeElement.blur();
  }

  @HostListener('document:keydown', ['$event'])
  public onDocumentKeydown(event: KeyboardEvent) {
    if (!this.isSearchAvailable()) return;
    if (event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.target instanceof Element && event.target.closest(keyHandlingElements)) return;
    // / needs Shift on some layouts, e.g. German
    if (event.shiftKey && event.key !== '/') return;
    switch (event.key) {
      case '/':
        this.searchInput()?.nativeElement.focus();
        this.searchInput()?.nativeElement.select();
        break;
      // without an active search the browser scrolls by a page as usual
      case 'PageDown':
        if (!this.search.isActive()) return;
        this.search.next();
        break;
      case 'PageUp':
        if (!this.search.isActive()) return;
        this.search.previous();
        break;
      default:
        return;
    }
    event.preventDefault();
  }

  public setShowRaw(showRaw: boolean) {
    this.showRawState.set(showRaw);
  }

  private updateEmbeddedNavigation() {
    const contentType = this.contentType();
    const hto = this.hto();
    const isEntityViewShown = !this.isRawViewShown()
      && (!contentType || contentType.toLowerCase() === MediaTypes.Siren.toLowerCase());
    const itemCount = isEntityViewShown
      ? hto.embeddedEntities.length + hto.embeddedLinkEntities.length
      : 0;
    this.embeddedNavigation.setItemCount(itemCount);
  }

  public setSearchOption(key: keyof SearchOptions, value: boolean) {
    const userGeneralSettings = this.userGeneralSettings();
    const searchOptions = { ...userGeneralSettings.searchOptions, [key]: value };
    this.store.dispatch(updateGeneralAppSettings({
      newGeneralSettings: userGeneralSettings.set("searchOptions", searchOptions)
    }));
    this.settingsService.SaveCurrentSettings();
  }

  public async exitApi() {
    if (await this.authService.redirectToLogoutIfSessionSupported(this.CurrentEntryPoint(), window.location.origin)) {
      return;
    }

    if (this.allowOnlyConfiguredEntryPoints()) {
      this.hypermediaClient.navigateToMainPage();
    } else {
      this.hypermediaClient.navigateToEntryPoint();
    }
  }
}

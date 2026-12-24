import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HypermediaClientService } from '../hypermedia-view/hypermedia-client.service';
import { AppConfig } from 'src/app.config.service';
import { ActivatedRoute } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { Store } from '@ngrx/store';
import { HypermediaViewModule } from "../hypermedia-view/hypermedia-view.module";
import { combineLatest } from 'rxjs';
import { CurrentEntryPoint } from '../store/entrypoint.reducer';
import { ApiPath } from '../hypermedia-view/api-path';
import { redirectToHuiPage } from '../utils/redirect';

@Component({
  selector: 'app-alias-page',
  imports: [HypermediaViewModule, MatIconModule],
  templateUrl: './alias-page.component.html',
  styleUrl: './alias-page.component.css'
})
export class AliasPageComponent {
  private hypermediaClientService = inject(HypermediaClientService);
  private store = inject<Store<{
    appConfig: AppConfig;
    currentEntryPoint: CurrentEntryPoint;
}>>(Store);
  private activatedRoute = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  private readonly errorState = signal<string | undefined>(undefined);
  public readonly error = this.errorState.asReadonly();

  constructor() {
    combineLatest(
        [
          this.store.select(state => state.appConfig.configuredEntryPoints),
          this.activatedRoute.url,
          this.activatedRoute.queryParams,
         ])
         .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: tuple => {
            const [configuredEntryPoints, urlSegments, queryParams] = tuple;
            if (configuredEntryPoints !== undefined && urlSegments !== undefined && queryParams !== undefined) {
              const path = urlSegments[urlSegments.length - 1].path;
              const config = configuredEntryPoints.find(e => e.alias == path);
              if (config) {
                this.errorState.set(undefined);
                const apiPath = new ApiPath();
                apiPath.initFromRouterParams(queryParams);
                apiPath.insert(config.entryPointUri, 0);
                redirectToHuiPage(
                  config.title,
                  path,
                  apiPath,
                  this.store,
                  this.hypermediaClientService,
                  { inplace: true });
              } else {
                const route = '/' + urlSegments.map(segment => segment.path).join('/');
                this.errorState.set(`Route "${route}" is not registered.`);
              }
            }
          }
        });
  }
}

import { Routes } from '@angular/router';
import { AliasPageComponent } from './alias-page/alias-page.component';
import { HypermediaControlComponent } from './hypermedia-view/hypermedia-control/hypermedia-control.component';
import { MainPageComponent } from './main-page/main-page.component';

export const appRoutes: Routes = [
  { path: 'hui', component: HypermediaControlComponent },
  { path: '', pathMatch: 'full', component: MainPageComponent },
  { path: '**', component: AliasPageComponent },
];

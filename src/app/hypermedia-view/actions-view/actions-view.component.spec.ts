import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ActionsViewComponent } from './actions-view.component';
import { AppConfigService } from 'src/app.config.service';
import { provideHypermediaClientServiceMock } from 'src/app/test/HypermediaClientServiceMock';
import { HypermediaAction, HttpMethodTypes } from '../siren-parser/hypermedia-action';
import { importStore } from '../../store/store-module';

describe('ActionViewComponent', () => {
  let component: ActionsViewComponent;
  let fixture: ComponentFixture<ActionsViewComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ActionsViewComponent, importStore()],
      providers: [
        provideHypermediaClientServiceMock(),
        { provide: AppConfigService, useValue: { actionPopupWarningConfigurations: [] } },
      ],
})
    .compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ActionsViewComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('keeps each action view with its action when actions sharing a URL change order', () => {
    const href = 'https://example.com/inspections/42';
    const update = Object.assign(new HypermediaAction(), { name: 'update', method: HttpMethodTypes.PUT, href });
    const remove = Object.assign(new HypermediaAction(), { name: 'delete', method: HttpMethodTypes.DELETE, href });
    const host: HTMLElement = fixture.nativeElement;

    fixture.componentRef.setInput('actions', [update, remove]);
    fixture.detectChanges();
    const [updateView, deleteView] = Array.from(host.querySelectorAll('app-parameterless-action-view'));
    expect(updateView).toBeDefined();
    expect(deleteView).toBeDefined();

    fixture.componentRef.setInput('actions', [remove, update]);
    fixture.detectChanges();
    const [firstView, secondView] = Array.from(host.querySelectorAll('app-parameterless-action-view'));
    expect(firstView).toBe(deleteView);
    expect(secondView).toBe(updateView);
  });
});

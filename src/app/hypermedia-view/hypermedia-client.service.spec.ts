import { TestBed, inject } from '@angular/core/testing';

import { HypermediaClientService } from './hypermedia-client.service';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { ObservableLruCache } from './api-access/observable-lru-cache';
import { SirenDeserializer } from './siren-parser/siren-deserializer';
import { SchemaSimplifier } from './siren-parser/schema-simplifier';
import { importStore } from '../store/store-module';
import { RouterTestingModule } from '@angular/router/testing';
import { GlobalNavigationEvents } from '../global-navigation.events';
import { AuthService } from './auth.service';
import { ProblemDetailsErrorService } from '../error-dialog/problem-details-error.service';
import { ActionType, HttpMethodTypes, HypermediaAction } from './siren-parser/hypermedia-action';
import { MediaTypes } from './MediaTypes';
import { isSignal, Signal } from '@angular/core';
import { SirenClientObject } from './siren-parser/siren-client-object';
import { Router } from '@angular/router';

describe('HypermediaClientService', () => {
  const ignoreActionResult = () => undefined;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        importStore(),
        RouterTestingModule,
      ],
      providers: [
        HypermediaClientService,
        provideHttpClient(withXhr()),
        provideHttpClientTesting(),
        ObservableLruCache,
        SirenDeserializer,
        SchemaSimplifier,
        GlobalNavigationEvents,
        { provide: AuthService, useValue: { probeSessionOnce: async () => undefined, refreshSession: async () => undefined } },
        { provide: ProblemDetailsErrorService, useValue: {} },
      ]
    });
  });

  it('should be created', inject([HypermediaClientService], (service: HypermediaClientService) => {
    expect(service).toBeTruthy();
  }));

  describe('busy signal', () => {
    let service: HypermediaClientService;
    let http: HttpTestingController;
    let busy: Signal<boolean>;

    beforeEach(() => {
      service = TestBed.inject(HypermediaClientService);
      http = TestBed.inject(HttpTestingController);
      busy = service.isBusy;
      expect(isSignal(busy)).withContext('isBusy must expose a signal').toBeTrue();
    });

    afterEach(() => http.verify());

    function startRequest(url: string) {
      const action = new HypermediaAction();
      action.actionType = ActionType.NoParameters;
      action.method = HttpMethodTypes.POST;
      action.href = url;
      action.type = MediaTypes.Json;
      service.executeAction(action, ignoreActionResult);
      return http.expectOne(url);
    }

    it('starts idle and does not expose a writable signal', () => {
      expect(busy()).toBeFalse();
      expect('set' in busy).toBeFalse();
      expect('update' in busy).toBeFalse();
    });

    it('is busy until a successful request finishes', () => {
      const request = startRequest('/busy-success');
      expect(busy()).toBeTrue();

      request.flush({});
      expect(busy()).toBeFalse();
    });

    it('returns to idle when a request fails', () => {
      spyOn(console, 'error');
      const request = startRequest('/busy-error');
      expect(busy()).toBeTrue();

      request.flush({ title: 'Request failed' }, { status: 500, statusText: 'Server Error' });
      expect(busy()).toBeFalse();
    });

    it('stays busy until the last overlapping request finishes', () => {
      const first = startRequest('/busy-first');
      const second = startRequest('/busy-second');
      expect(busy()).toBeTrue();

      second.flush({});
      expect(busy()).toBeTrue();

      first.flush({});
      expect(busy()).toBeFalse();
    });
  });

  describe('response signals', () => {
    interface ResponseSignals {
      hypermediaObject: Signal<SirenClientObject>;
      rawObject: Signal<object>;
      contentType: Signal<string | undefined>;
      navPaths: Signal<string[]>;
    }

    let service: HypermediaClientService;
    let state: ResponseSignals;
    let http: HttpTestingController;

    beforeEach(() => {
      service = TestBed.inject(HypermediaClientService);
      state = service;
      http = TestBed.inject(HttpTestingController);
      spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    });

    afterEach(() => http.verify());

    function hasResponseSignals(): boolean {
      const signals = [state.hypermediaObject, state.rawObject, state.contentType, state.navPaths];
      expect(signals.every(isSignal)).withContext('all four response values must be signals').toBeTrue();
      return signals.every(isSignal);
    }

    async function navigate(body: Blob, contentType: string) {
      const navigation = service.Navigate('https://example.com/api');
      await Promise.resolve();
      http.expectOne('https://example.com/api').flush(body, {
        headers: { 'Content-Type': contentType }
      });
      await navigation;
    }

    it('exposes read-only signals with the existing initial values', () => {
      if (!hasResponseSignals()) return;
      expect(state.hypermediaObject().title).toBe('');
      expect(state.hypermediaObject().embeddedEntities).toEqual([]);
      expect(state.rawObject()).toEqual({});
      expect(state.contentType()).toBeUndefined();
      expect(state.navPaths()).toEqual([]);
      for (const value of [state.hypermediaObject, state.rawObject, state.contentType, state.navPaths]) {
        expect('set' in value).toBeFalse();
        expect('update' in value).toBeFalse();
      }
    });

    it('updates all four signals after navigating to a Siren response', async () => {
      if (!hasResponseSignals()) return;
      const body = { title: 'API root', properties: { name: 'Example' } };
      await navigate(new Blob([JSON.stringify(body)]), MediaTypes.Siren);

      expect(state.hypermediaObject().title).toBe('API root');
      expect(state.rawObject()).toEqual(body);
      expect(state.contentType()).toBe(MediaTypes.Siren);
      expect(state.navPaths()).toEqual(['https://example.com/api']);
    });

    it('clears the Siren object when the next response is plain JSON', async () => {
      if (!hasResponseSignals()) return;
      await navigate(new Blob(['{"title":"API root"}']), MediaTypes.Siren);
      await navigate(new Blob(['{"message":"Plain JSON"}']), MediaTypes.Json);

      expect(state.hypermediaObject().title).toBe('');
      expect(state.rawObject()).toEqual({ message: 'Plain JSON' });
      expect(state.contentType()).toBe(MediaTypes.Json);
    });

    it('retains the raw Blob and navigation paths for invalid JSON', async () => {
      if (!hasResponseSignals()) return;
      spyOn(console, 'error');
      const body = new Blob(['not JSON']);
      await navigate(body, MediaTypes.Json);

      expect(state.hypermediaObject().title).toBe('');
      expect(state.rawObject()).toBe(body);
      expect(state.contentType()).toBe(MediaTypes.Json);
      expect(state.navPaths()).toEqual(['https://example.com/api']);
    });
  });

  it('sends files and JSON parameters as separately named multipart parts', inject(
    [HypermediaClientService, HttpTestingController],
    (service: HypermediaClientService, httpTestingController: HttpTestingController) => {
      const action = new HypermediaAction();
      action.actionType = ActionType.FileUpload;
      action.method = HttpMethodTypes.POST;
      action.href = '/upload';
      action.type = MediaTypes.FormData;
      action.fileParameterName = 'UploadFiles';
      action.waheActionParameterName = 'UploadCarImageParameters';
      action.files = [new File(['image'], 'car.png', {type: 'image/png'})];
      action.parameters = {text: 'Front view', flag: true};

      service.executeAction(action, ignoreActionResult);

      const request = httpTestingController.expectOne('/upload');
      const body = request.request.body as FormData;
      expect(body instanceof FormData).toBeTrue();
      expect((body.get('UploadFiles') as File).name).toBe('car.png');
      expect(body.get('UploadCarImageParameters')).toBe('{"text":"Front view","flag":true}');
      expect(request.request.headers.has('Content-Type')).toBeFalse();
      request.flush({});
      httpTestingController.verify();
    },
  ));

  it('keeps file-only multipart actions free of JSON parts', inject(
    [HypermediaClientService, HttpTestingController],
    (service: HypermediaClientService, httpTestingController: HttpTestingController) => {
      const action = new HypermediaAction();
      action.actionType = ActionType.FileUpload;
      action.method = HttpMethodTypes.POST;
      action.href = '/upload';
      action.type = MediaTypes.FormData;
      action.fileParameterName = 'UploadFiles';
      action.files = [new File(['image'], 'car.png', {type: 'image/png'})];

      service.executeAction(action, ignoreActionResult);

      const request = httpTestingController.expectOne('/upload');
      const body = request.request.body as FormData;
      expect((body.get('UploadFiles') as File).name).toBe('car.png');
      expect(body.get('UploadCarImageParameters')).toBeNull();
      request.flush({});
      httpTestingController.verify();
    },
  ));

  it('keeps JSON actions as JSON request bodies', inject(
    [HypermediaClientService, HttpTestingController],
    (service: HypermediaClientService, httpTestingController: HttpTestingController) => {
      const action = new HypermediaAction();
      action.actionType = ActionType.JsonObjectParameters;
      action.method = HttpMethodTypes.POST;
      action.href = '/json-action';
      action.type = MediaTypes.Json;
      action.parameters = {text: 'value', flag: true};

      service.executeAction(action, ignoreActionResult);

      const request = httpTestingController.expectOne('/json-action');
      expect(request.request.body).toEqual({text: 'value', flag: true});
      request.flush({});
      httpTestingController.verify();
    },
  ));
});

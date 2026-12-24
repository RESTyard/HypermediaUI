import { isSignal, Signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { isSuccess } from 'fnxt/result';
import { AuthService } from './auth.service';

describe('AuthService user name signal', () => {
  let service: AuthService;
  let http: HttpTestingController;
  let userName: Signal<string | undefined>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [AuthService, provideHttpClient(withXhr()), provideHttpClientTesting()]
    });
    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
    userName = service.userName;
  });

  afterEach(() => http.verify());

  function hasUserNameSignal() {
    expect(isSignal(userName)).withContext('userName must expose a signal').toBeTrue();
    return isSignal(userName);
  }

  async function setSession(name: string) {
    const session = service.getSession('https://example.com/api');
    const request = http.expectOne('https://example.com/bff/session');
    expect(request.request.withCredentials).toBeTrue();
    request.flush({ isAuthenticated: true, name });
    expect(isSuccess(await session)).toBeTrue();
  }

  it('starts without a user name and exposes no write API', () => {
    if (!hasUserNameSignal()) return;
    expect(userName()).toBeUndefined();
    expect('set' in userName).toBeFalse();
    expect('update' in userName).toBeFalse();
  });

  it('updates the name when an authenticated session changes', async () => {
    if (!hasUserNameSignal()) return;
    await setSession('Alice');
    expect(userName()).toBe('Alice');
    await setSession('Bob');
    expect(userName()).toBe('Bob');
  });

  it('clears the name when the session is no longer authenticated', async () => {
    if (!hasUserNameSignal()) return;
    await setSession('Alice');
    const session = service.getSession('https://example.com/api');
    http.expectOne('https://example.com/bff/session').flush({ isAuthenticated: false, name: 'Alice' });

    expect(isSuccess(await session)).toBeTrue();
    expect(userName()).toBeUndefined();
  });

  it('preserves the previous name when the session request fails', async () => {
    if (!hasUserNameSignal()) return;
    await setSession('Alice');
    const session = service.getSession('https://example.com/api');
    http.expectOne('https://example.com/bff/session').flush({}, { status: 500, statusText: 'Server Error' });

    expect(isSuccess(await session)).toBeFalse();
    expect(userName()).toBe('Alice');
  });

  it('preserves the previous name when the session response is invalid', async () => {
    if (!hasUserNameSignal()) return;
    await setSession('Alice');
    const session = service.getSession('https://example.com/api');
    http.expectOne('https://example.com/bff/session').flush({ name: 'Bob' });

    expect(isSuccess(await session)).toBeFalse();
    expect(userName()).toBe('Alice');
  });
});

import { HttpHeaders } from "@angular/common/http";
import { ProblemDetailsError } from "../error-dialog/problem-details-error";
import { ApiPath } from "../hypermedia-view/api-path";
import { ActionResults, HypermediaClientService, IHypermediaClientService } from "../hypermedia-view/hypermedia-client.service";
import { HypermediaAction } from "../hypermedia-view/siren-parser/hypermedia-action";
import { SirenClientObject } from "../hypermedia-view/siren-parser/siren-client-object";
import { ClassProvider, signal } from "@angular/core";

export function provideHypermediaClientServiceMock(): ClassProvider {
    return {
        provide: HypermediaClientService,
        useClass: HypermediaClientServiceMock,
    }
};

export class HypermediaClientServiceMock implements IHypermediaClientService {
    public readonly isBusy = signal(false);
    public readonly hypermediaObject = signal(new SirenClientObject());
    public readonly rawObject = signal<object>({});
    public readonly contentType = signal<string | undefined>(undefined);
    public readonly navPaths = signal<string[]>([]);
    public getBrowserUrl = (url: string): string => url;
    public navigateToEntryPoint = (): void => {
        throw new Error("Method not implemented.");
    }
    public NavigateToApiPath = (_apiPath: ApiPath): void => {
        throw new Error("Method not implemented.");
    }
    get currentApiPath(): ApiPath {
        return new ApiPath();
    }
    public buildBrowserUrl = (): string => '';
    public Navigate = (_url: string): void => {
        throw new Error("Method not implemented.");
    }
    public DownloadAsFile = (_downloadUrl: string): void => {
        throw new Error("Method not implemented.");
    }
    public navigateToMainPage = (): void => {
        throw new Error("Method not implemented.");
    }
    public createHeaders = (_withContentType: string | null): HttpHeaders => {
        throw new Error("Method not implemented.");
    }
    public createWaheStyleActionParameters = (_action: HypermediaAction) => {
        throw new Error("Method not implemented.");
    }
    public executeAction = (_action: HypermediaAction, _actionResult: (actionResults: ActionResults, resultLocation: string | null, content: any, problemDetailsError: ProblemDetailsError | null) => void) => {
        throw new Error("Method not implemented.");
    }
}

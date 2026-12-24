import { Component, effect, input, signal } from '@angular/core';
import { RawViewComponent } from '../../raw-view/raw-view.component';

@Component({
    selector: 'app-json-preview',
    templateUrl: './json-preview.component.html',
    styleUrl: './json-preview.component.css',
    imports: [RawViewComponent]
})
export class JsonPreviewComponent {
  public readonly blob = input<Blob | unknown | undefined>();

  public static readonly supportedMimeTypes = new Set([
    'application/json'
  ]);

  private readonly jsonObjectState = signal<unknown | undefined>(undefined);
  public readonly jsonObject = this.jsonObjectState.asReadonly();

  constructor() {
    effect(onCleanup => {
      const blob = this.blob();
      let active = true;
      onCleanup(() => { active = false; });
      if (blob instanceof Blob) {
        void this.readJson(blob, () => active && this.blob() === blob);
      } else if (blob && typeof blob === 'object') {
        // Already parsed objects (including arrays) can be shown directly.
        this.jsonObjectState.set(blob);
      } else {
        this.jsonObjectState.set(null);
      }
    });
  }

  private async readJson(blob: Blob, isCurrent: () => boolean) {
    try {
      const text = await blob.text();
      if (!isCurrent()) return;
      this.jsonObjectState.set(JSON.parse(text));
    } catch (e) {
      if (!isCurrent()) return;
      console.error('Error parsing JSON blob', e);
      this.jsonObjectState.set({ error: 'Failed to parse JSON content' });
    }
  }
}

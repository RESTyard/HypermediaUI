import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import hljs from 'highlight.js/lib/core';
import markdown from 'highlight.js/lib/languages/markdown';
import xml from 'highlight.js/lib/languages/xml';
import yaml from 'highlight.js/lib/languages/yaml';
import ini from 'highlight.js/lib/languages/ini';
import json from 'highlight.js/lib/languages/json';
import plaintext from 'highlight.js/lib/languages/plaintext';
import { MatButton } from '@angular/material/button';
import { MatMenuTrigger, MatMenu, MatMenuItem } from '@angular/material/menu';
import { MatIcon } from '@angular/material/icon';

hljs.registerLanguage('markdown', markdown);
hljs.registerLanguage('xml', xml);
hljs.registerLanguage('yaml', yaml);
hljs.registerLanguage('toml', ini);
hljs.registerLanguage('json', json);
hljs.registerLanguage('plaintext', plaintext);

@Component({
    selector: 'app-text-preview',
    templateUrl: './text-preview.component.html',
    styleUrl: './text-preview.component.css',
    imports: [MatButton, MatMenuTrigger, MatIcon, MatMenu, MatMenuItem]
})
export class TextPreviewComponent {
  private readonly sanitizer = inject(DomSanitizer);

  public readonly blob = input<Blob>();
  public readonly contentType = input<string>();

  public static readonly supportedMimeTypes = new Set([
    'text/markdown',
    'text/x-markdown',
    'text/plain',
    'text/csv',
    'application/csv',
    'application/vnd.ms-excel',
    'application/xml',
    'text/xml',
    'text/html',
    'application/json',
    'text/toml',
    'text/yaml',
    'application/octet-stream'
  ]);

  public static readonly mimeTypeToLanguage: Record<string, string> = {
    'text/markdown': 'markdown',
    'text/x-markdown': 'markdown',
    'text/plain': 'plaintext',
    'text/csv': 'plaintext',
    'application/csv': 'plaintext',
    'application/vnd.ms-excel': 'plaintext',
    'application/xml': 'xml',
    'text/xml': 'xml',
    'text/html': 'html',
    'application/json': 'json',
    'text/toml': 'toml',
    'text/yaml': 'yaml',
    'application/octet-stream': 'plaintext'
  };

  private readonly textContentState = signal<string | undefined>(undefined);
  public readonly textContent = this.textContentState.asReadonly();
  private readonly readFailedState = signal(false);
  private readonly forceTextRenderingState = signal(false);
  public readonly forceTextRendering = this.forceTextRenderingState.asReadonly();
  private readonly selectedLanguageState = signal<string | undefined>(undefined);
  public readonly selectedLanguage = this.selectedLanguageState.asReadonly();
  public readonly isOctetStream = computed(() => this.contentType()?.toLowerCase() === 'application/octet-stream');
  private readonly language = computed(() => {
    const mimeType = this.contentType() || this.blob()?.type;
    return this.selectedLanguage() ?? TextPreviewComponent.mimeTypeToLanguage[mimeType?.toLowerCase() ?? ''] ?? 'plaintext';
  });
  public readonly highlightedHtml = computed<SafeHtml | undefined>(() => {
    const text = this.textContent();
    if (text === undefined || this.readFailedState() || this.language() === 'plaintext') return undefined;
    try {
      // Only trust highlight.js output, which escapes source markup; plaintext uses interpolation.
      const result = hljs.highlight(text, { language: this.language() });
      return this.sanitizer.bypassSecurityTrustHtml(result.value);
    } catch (_) {
      // Unsupported languages fall back to Angular's escaped text interpolation.
      return undefined;
    }
  });
  public readonly languages = Array.from(new Set(Array.from(TextPreviewComponent.supportedMimeTypes)
    .map(mimeType => TextPreviewComponent.mimeTypeToLanguage[mimeType])
    .filter((lang): lang is string => !!lang && lang !== 'plaintext'))).sort();

  constructor() {
    effect(onCleanup => {
      const blob = this.blob();
      let active = true;
      onCleanup(() => { active = false; });
      if (blob instanceof Blob) {
        void this.readText(blob, () => active && this.blob() === blob);
      } else {
        this.textContentState.set(undefined);
        this.readFailedState.set(false);
      }
    });
  }

  toggleForceTextRendering() {
    this.forceTextRenderingState.update(force => !force);
  }

  selectLanguage(lang: string | undefined) {
    this.selectedLanguageState.set(lang);
  }

  private async readText(blob: Blob, isCurrent: () => boolean) {
    try {
      const text = await blob.text();
      if (!isCurrent()) return;
      this.readFailedState.set(false);
      this.textContentState.set(text);
    } catch (e) {
      if (!isCurrent()) return;
      console.error('Error reading text content', e);
      this.readFailedState.set(true);
      this.textContentState.set('Error reading text content');
    }
  }
}

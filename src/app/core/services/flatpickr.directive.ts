import {
  AfterViewInit,
  Directive,
  ElementRef,
  forwardRef,
  Input,
  OnChanges,
  OnDestroy,
  SimpleChanges,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import flatpickr from 'flatpickr';
import type { Instance as FlatpickrInstance } from 'flatpickr/dist/types/instance';
import type { Options as FlatpickrOptions } from 'flatpickr/dist/types/options';

import { French } from 'flatpickr/dist/l10n/fr.js';
import { Arabic } from 'flatpickr/dist/l10n/ar.js';

@Directive({
  selector: 'input[flatpickr]',
  standalone: true,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => FlatpickrDirective),
      multi: true,
    },
  ],
})
export class FlatpickrDirective implements ControlValueAccessor, AfterViewInit, OnChanges, OnDestroy {
  @Input('flatpickr') mode: 'date' | 'time' | 'datetime' = 'date';
  @Input() fpLang: string = 'en';

  private fp?: FlatpickrInstance;
  private onChange: (v: any) => void = () => {};
  private onTouched: () => void = () => {};
  private lastWrittenValue: any = null;

  constructor(private el: ElementRef<HTMLInputElement>) {}

  ngAfterViewInit(): void {
    this.init();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['fpLang'] && this.fp) {
      this.fp.set('locale', this.getLocale(this.fpLang) as any);
    }
  }

  ngOnDestroy(): void {
    this.fp?.destroy();
    this.fp = undefined;
  }

  writeValue(value: any): void {
    this.lastWrittenValue = value;
    if (!this.fp) return;

    if (value === null || value === undefined || value === '') {
      this.fp.clear();
      return;
    }
    this.fp.setDate(value, false);
  }

  registerOnChange(fn: any): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: any): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.el.nativeElement.disabled = isDisabled;
  }

  private init(): void {
    const options: Partial<FlatpickrOptions> = {
      disableMobile: true,
      allowInput: true,
      locale: this.getLocale(this.fpLang) as any,
      onChange: (_dates: Date[], dateStr: string) => {
        this.onChange(dateStr);
      },
      onClose: () => {
        this.onTouched();
      },
    };

    if (this.mode === 'date') {
      Object.assign(options, {
        altInput: true,
        altFormat: 'd/m/Y',
        dateFormat: 'Y-m-d',
      } satisfies Partial<FlatpickrOptions>);
    } else if (this.mode === 'time') {
      Object.assign(options, {
        enableTime: true,
        noCalendar: true,
        time_24hr: true,
        altInput: true,
        altFormat: 'H:i',
        dateFormat: 'H:i',
      } satisfies Partial<FlatpickrOptions>);
    } else {
      Object.assign(options, {
        enableTime: true,
        time_24hr: true,
        altInput: true,
        altFormat: 'd/m/Y H:i',
        dateFormat: 'Y-m-d H:i',
      } satisfies Partial<FlatpickrOptions>);
    }

    this.fp = flatpickr(this.el.nativeElement, options as FlatpickrOptions);

    if (this.lastWrittenValue !== null && this.lastWrittenValue !== undefined && this.lastWrittenValue !== '') {
      this.fp.setDate(this.lastWrittenValue, false);
    }
  }

  private getLocale(langRaw: string) {
    const lang = (langRaw || 'en').toLowerCase();
    if (lang.startsWith('fr')) return French;
    if (lang.startsWith('ar')) return Arabic;
    return undefined; // EN default
  }
}

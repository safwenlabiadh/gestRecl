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

type DateLike = Date | string | null | undefined;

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
export class FlatpickrDirective
  implements ControlValueAccessor, AfterViewInit, OnChanges, OnDestroy
{
  @Input('flatpickr') mode: 'date' | 'time' | 'datetime' = 'date';
  @Input() fpLang: string = 'en';

  @Input() fpMinDate: DateLike = null;
  @Input() fpMaxDate: DateLike = null;
  @Input() fpDisable: FlatpickrOptions['disable'] | null = null;
  @Input() fpEnable: FlatpickrOptions['enable'] | null = null;

  private fp?: FlatpickrInstance;
  private onChange: (v: any) => void = () => {};
  private onTouched: () => void = () => {};
  private lastWrittenValue: any = null;

  constructor(private el: ElementRef<HTMLInputElement>) {}

  ngAfterViewInit(): void {
    this.init();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (!this.fp) return;

    if (changes['fpLang']) {
      const locale = this.getLocale(this.fpLang);
      if (locale) this.fp.set('locale', locale as any);
    }

    if (changes['fpMinDate']) {
      this.fp.set('minDate', this.normalizeDate(this.fpMinDate));
    }

    if (changes['fpMaxDate']) {
      this.fp.set('maxDate', this.normalizeDate(this.fpMaxDate));
      this.jumpToMaxIfEmpty();
    }

    if (changes['fpDisable']) {
      this.fp.set('disable', this.fpDisable ?? []);
    }

    // ✅ CRITICAL FIX:
    // Do NOT default to [] because enable: [] disables everything
    if (changes['fpEnable']) {
      if (this.fpEnable == null) {
        // reset to default behavior (all enabled)
        this.fp.set('enable', undefined as any);
      } else {
        this.fp.set('enable', this.fpEnable);
      }
    }
  }

  ngOnDestroy(): void {
    this.fp?.destroy();
    this.fp = undefined;
  }

  writeValue(value: any): void {
    this.lastWrittenValue = value;

    if (!this.fp) return;

    if (!value) {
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

      minDate: this.normalizeDate(this.fpMinDate),
      maxDate: this.normalizeDate(this.fpMaxDate),
      disable: this.fpDisable ?? [],

      // ✅ CRITICAL FIX:
      // Only set enable if provided; otherwise DON'T set it
      ...(this.fpEnable != null ? { enable: this.fpEnable } : {}),

      onReady: (_dates, _str, instance) => {
        this.fp = instance;
        this.jumpToMaxIfEmpty();

        if (this.lastWrittenValue) {
          instance.setDate(this.lastWrittenValue, false);
        }
      },

      onOpen: () => {
        this.jumpToMaxIfEmpty();
      },

      onChange: (_dates: Date[], dateStr: string) => {
        this.onChange(dateStr);
      },

      onClose: () => {
        this.onTouched();
      },
    };

    const locale = this.getLocale(this.fpLang);
    if (locale) options.locale = locale as any;

    if (this.mode === 'date') {
      Object.assign(options, {
        altInput: true,
        altFormat: 'd/m/Y',
        dateFormat: 'Y-m-d',
      });
    } else if (this.mode === 'time') {
      Object.assign(options, {
        enableTime: true,
        noCalendar: true,
        time_24hr: true,
        altInput: true,
        altFormat: 'H:i',
        dateFormat: 'H:i',
      });
    } else {
      Object.assign(options, {
        enableTime: true,
        time_24hr: true,
        altInput: true,
        altFormat: 'd/m/Y H:i',
        dateFormat: 'Y-m-d H:i',
      });
    }

    flatpickr(this.el.nativeElement, options as FlatpickrOptions);
  }

  private jumpToMaxIfEmpty(): void {
    if (!this.fp) return;
    if (this.fp.selectedDates?.length) return;

    const max = this.normalizeDate(this.fpMaxDate);
    if (!max) return;

    this.fp.jumpToDate(max as any);
  }

  private normalizeDate(value: DateLike): Date | string | undefined {
    if (!value) return undefined;

    if (value instanceof Date && !isNaN(value.getTime())) {
      return new Date(value.getFullYear(), value.getMonth(), value.getDate());
    }

    if (typeof value === 'string' && value.trim() !== '') {
      return value;
    }

    return undefined;
  }

  private getLocale(langRaw: string) {
    const lang = (langRaw || 'en').toLowerCase();
    if (lang.startsWith('fr')) return French;
    if (lang.startsWith('ar')) return Arabic;
    return null;
  }
}
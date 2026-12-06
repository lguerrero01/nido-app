import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-bird-quantity',
  template: `
    <p>Disponibles: {{ stock() }}</p>
    @if (stock() > 0) {
      <div class="nido-quantity-controls">
        <button
          type="button"
          [disabled]="disabled() || quantity() <= 1"
          [attr.aria-label]="'Restar un ave de ' + name()"
          (click)="setQuantity(quantity() - 1)"
        >
          −
        </button>
        <input
          #field
          type="number"
          inputmode="numeric"
          min="1"
          [max]="stock()"
          step="1"
          [value]="quantity()"
          [disabled]="disabled()"
          [attr.aria-label]="'Cantidad de aves de ' + name()"
          (change)="field.value = setQuantity(field.valueAsNumber)"
        />
        <button
          type="button"
          [disabled]="disabled() || quantity() >= stock()"
          [attr.aria-label]="'Sumar un ave de ' + name()"
          (click)="setQuantity(quantity() + 1)"
        >
          +
        </button>
      </div>
    } @else {
      <strong>Agotado</strong>
    }
  `,
  styles: `
    p {
      margin: 4px 0;
    }
    .nido-quantity-controls {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 4px;
    }
    button,
    input {
      min-height: 44px;
      border: 1px solid var(--ion-color-medium);
      border-radius: 8px;
      background: var(--ion-background-color);
      color: var(--ion-text-color);
      text-align: center;
    }
    button {
      min-width: 44px;
      font-size: 1.15rem;
    }
    button:disabled {
      opacity: 0.5;
    }
    input {
      width: 4rem;
    }
  `,
})
export class BirdQuantityComponent {
  readonly name = input.required<string>();
  readonly stock = input.required<number>();
  readonly quantity = input.required<number>();
  readonly disabled = input(false);
  readonly quantityChange = output<number>();

  protected setQuantity(value: number): string {
    const quantity = Math.min(this.stock(), Math.max(1, Number.isFinite(value) ? Math.trunc(value) : 1));
    this.quantityChange.emit(quantity);
    return String(quantity);
  }
}

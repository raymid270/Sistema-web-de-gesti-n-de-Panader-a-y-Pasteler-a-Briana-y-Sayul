export class Dinero {
  private constructor(readonly centimos: number, readonly moneda = 'PEN') {}

  static desdeSoles(amount: number, moneda = 'PEN'): Dinero {
    if (!Number.isFinite(amount) || amount < 0) throw new RangeError('El dinero debe ser positivo y finito.');
    return new Dinero(Math.round(amount * 100), moneda);
  }

  static desdeCentimos(centimos: number, moneda = 'PEN'): Dinero {
    if (!Number.isSafeInteger(centimos) || centimos < 0) throw new RangeError('Centimos inválidos.');
    return new Dinero(centimos, moneda);
  }

  sumar(other: Dinero): Dinero {
    this.assertSameCurrency(other);
    return Dinero.desdeCentimos(this.centimos + other.centimos, this.moneda);
  }

  multiplicar(quantity: number): Dinero {
    if (!Number.isSafeInteger(quantity) || quantity < 0) throw new RangeError('Cantidad inválida.');
    return Dinero.desdeCentimos(this.centimos * quantity, this.moneda);
  }

  toSoles(): number { return this.centimos / 100; }
  private assertSameCurrency(other: Dinero): void {
    if (this.moneda !== other.moneda) throw new Error('No se pueden operar monedas diferentes.');
  }
}

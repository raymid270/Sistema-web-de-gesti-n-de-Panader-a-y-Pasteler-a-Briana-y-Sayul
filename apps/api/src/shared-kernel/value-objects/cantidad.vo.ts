export class Cantidad {
  private constructor(readonly valor: number) {}
  static crear(valor: number): Cantidad {
    if (!Number.isSafeInteger(valor) || valor <= 0) throw new RangeError('La cantidad debe ser un entero positivo.');
    return new Cantidad(valor);
  }
  sumar(otra: Cantidad): Cantidad { return Cantidad.crear(this.valor + otra.valor); }
}

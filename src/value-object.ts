export abstract class ValueObject<T> {
    protected constructor(protected readonly value: T) {}

    getValue(): T {
        return this.value;
    }

    equals ( other: ValueObject<T> ): boolean {
        return JSON.stringify(other.getValue()) === JSON.stringify(this.getValue());
    }

    toString(): string {
        return String(this.value);
    }
}